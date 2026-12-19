import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { createSessionToken, getSessionCookieOptions } from "@/lib/auth/session";
import { createServerDbClient, PUBLIC_PROFILE_COLUMNS } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as {
      fullName?: string;
      username?: string;
      email?: string;
      password?: string;
    };

    const fullName = (body.fullName ?? "").trim();
    const rawUsername = (body.username ?? "").trim().toLowerCase();
    const username = rawUsername.replace(/[^a-z0-9_]/g, "");
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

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

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Masukkan alamat email yang valid." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password minimal 6 karakter." },
        { status: 400 }
      );
    }

    const supabase = createServerDbClient();

    // Cek apakah email atau username sudah digunakan
    const { data: existing, error: checkErr } = await supabase
      .from("profiles")
      .select("id, email, username")
      .or(`email.eq.${email},username.eq.${username}`)
      .limit(1);

    if (checkErr) {
      return NextResponse.json(
        {
          error:
            "Gagal memeriksa data akun. Pastikan file supabase/schema_custom_auth.sql sudah dijalankan di Supabase SQL Editor.",
        },
        { status: 500 }
      );
    }

    if (existing && existing.length > 0) {
      const taken = existing[0];
      if (taken.email === email) {
        return NextResponse.json(
          { error: "Email tersebut sudah terdaftar. Silakan masuk saja." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Username sudah dipakai orang lain. Coba username lain." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);

    const { data: created, error: insertErr } = await supabase
      .from("profiles")
      .insert({
        full_name: fullName,
        username,
        email,
        password_hash: passwordHash,
      })
      .select(PUBLIC_PROFILE_COLUMNS)
      .single();

    if (insertErr || !created) {
      return NextResponse.json(
        {
          error:
            insertErr?.message ??
            "Gagal membuat akun. Pastikan schema_custom_auth.sql sudah dijalankan.",
        },
        { status: 500 }
      );
    }

    const token = await createSessionToken(created.id as string);
    const response = NextResponse.json({ user: created }, { status: 201 });
    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat mendaftar." },
      { status: 500 }
    );
  }
}
