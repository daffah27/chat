import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { createServerDbClient, PUBLIC_PROFILE_COLUMNS } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Database belum dikonfigurasi." },
      { status: 500 }
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    return NextResponse.json(
      { error: "Sesi Anda telah berakhir. Silakan login kembali." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      fullName?: string;
      username?: string;
      bio?: string;
      avatarUrl?: string;
      currentPassword?: string;
      newPassword?: string;
    };

    const fullName = (body.fullName ?? "").trim();
    const username = (body.username ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");
    const bio = (body.bio ?? "").trim().slice(0, 160);
    const avatarUrlRaw = (body.avatarUrl ?? "").trim();
    const currentPassword = body.currentPassword ?? "";
    const newPassword = body.newPassword ?? "";

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap minimal 2 karakter." },
        { status: 400 }
      );
    }

    if (username.length < 3) {
      return NextResponse.json(
        { error: "Username minimal 3 karakter (huruf kecil, angka, atau underscore)." },
        { status: 400 }
      );
    }

    let avatarUrl: string | null = null;
    if (avatarUrlRaw) {
      if (
        !avatarUrlRaw.startsWith("https://") &&
        !avatarUrlRaw.startsWith("http://")
      ) {
        return NextResponse.json(
          { error: "URL foto profil harus diawali dengan https:// atau http://" },
          { status: 400 }
        );
      }
      avatarUrl = avatarUrlRaw;
    }

    const supabase = createServerDbClient();

    // Cek apakah username sudah dipakai pengguna lain
    const { data: existingUsername } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", username)
      .neq("id", session.userId)
      .maybeSingle();

    if (existingUsername) {
      return NextResponse.json(
        { error: "Username tersebut sudah dipakai orang lain." },
        { status: 409 }
      );
    }

    const updatePayload: Record<string, string | null> = {
      full_name: fullName,
      username,
      bio: bio || null,
      avatar_url: avatarUrl,
    };

    // Opsional: ganti password jika diisi
    if (newPassword) {
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "Password baru minimal 6 karakter." },
          { status: 400 }
        );
      }

      if (!currentPassword) {
        return NextResponse.json(
          { error: "Masukkan password lama Anda untuk mengganti password." },
          { status: 400 }
        );
      }

      const { data: currentRow } = await supabase
        .from("profiles")
        .select("password_hash")
        .eq("id", session.userId)
        .maybeSingle();

      if (!currentRow || !verifyPassword(currentPassword, currentRow.password_hash as string)) {
        return NextResponse.json(
          { error: "Password lama tidak sesuai." },
          { status: 400 }
        );
      }

      updatePayload.password_hash = hashPassword(newPassword);
    }

    const { data: updated, error: updateErr } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", session.userId)
      .select(PUBLIC_PROFILE_COLUMNS)
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        { error: updateErr?.message ?? "Gagal menyimpan perubahan profil." },
        { status: 500 }
      );
    }

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat memperbarui profil." },
      { status: 500 }
    );
  }
}
