import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { createServerDbClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 500 }
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { conversationId?: string };
    const conversationId = (body.conversationId ?? "").trim();
    if (!conversationId) {
      return NextResponse.json(
        { error: "conversationId wajib diisi." },
        { status: 400 }
      );
    }

    const supabase = createServerDbClient();
    const now = new Date().toISOString();

    // Coba via RPC security definer dulu (anti terblokir RLS)
    const { data: rpcCount, error: rpcErr } = await supabase.rpc(
      "mark_messages_read",
      {
        p_conversation_id: conversationId,
        p_reader_id: session.userId,
      }
    );

    if (!rpcErr) {
      return NextResponse.json({
        ok: true,
        readAt: now,
        updatedCount: typeof rpcCount === "number" ? rpcCount : 0,
      });
    }

    // Fallback ke UPDATE langsung jika RPC belum dijalankan
    const { data, error } = await supabase
      .from("messages")
      .update({ read_at: now })
      .eq("conversation_id", conversationId)
      .neq("sender_id", session.userId)
      .is("read_at", null)
      .select("id");

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      readAt: now,
      updatedCount: data?.length ?? 0,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menandai pesan sudah dibaca." },
      { status: 500 }
    );
  }
}
