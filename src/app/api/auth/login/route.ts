import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken, getSessionCookieOptions } from "@/lib/auth/session";
import { createServerDbClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Database belum dikonfigurasi." },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as {
      identifier?: string;
      email?: string;
      password?: string;
    };

    const identifier = (body.identifier ?? body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email/username dan password wajib diisi." },
        { status: 400 }
      );
    }

    const supabase = createServerDbClient();

    const column = identifier.includes("@") ? "email" : "username";
    const { data: user, error: queryErr } = await supabase
      .from("profiles")
      .select("id, email, username, full_name, avatar_url, bio, created_at, password_hash")
      .eq(column, identifier)
      .maybeSingle();

    if (queryErr) {
      return NextResponse.json(
        {
          error:
            "Gagal terhubung ke database. Pastikan database/schema_custom_auth.sql sudah dijalankan.",
        },
        { status: 500 }
      );
    }

    if (!user || !user.password_hash) {
      return NextResponse.json(
        {
          error:
            "Akun tidak ditemukan atau belum memiliki password baru. Silakan daftar akun baru.",
        },
        { status: 401 }
      );
    }

    const isValid = verifyPassword(password, user.password_hash as string);
    if (!isValid) {
      return NextResponse.json(
        { error: "Email/username atau password salah." },
        { status: 401 }
      );
    }

    const token = await createSessionToken(user.id as string);
    const { password_hash: _removed, ...safeUser } = user;
    void _removed;

    const response = NextResponse.json({ user: safeUser }, { status: 200 });
    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat login." },
      { status: 500 }
    );
  }
}
