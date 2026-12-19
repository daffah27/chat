"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === "register";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? {
            fullName: fullName.trim(),
            username: username.trim().toLowerCase(),
            email: email.trim().toLowerCase(),
            password,
          }
        : {
            identifier: identifier.trim().toLowerCase(),
            password,
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setError(data.error ?? "Gagal memproses permintaan. Silakan coba lagi.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi. Coba lagi beberapa saat.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="h-[100dvh] w-full overflow-y-auto bg-[#0b141a] text-[#e9edef] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#222e35] bg-[#111b21] p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-14 w-14 rounded-2xl bg-[#00a884] flex items-center justify-center shadow-lg shadow-[#00a884]/25 mb-3">
            <MessageCircle className="w-7 h-7 text-white fill-white/15" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Ngobrol</h1>
          <p className="text-sm text-[#8696a0] mt-1">
            {isRegister
              ? "Buat akun gratis & langsung masuk tanpa konfirmasi email"
              : "Masuk dengan email atau username untuk mulai chat"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister ? (
            <>
              <div>
                <label htmlFor="fullName" className="block text-xs font-medium text-[#aebac1] mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full rounded-xl bg-[#2a3942] border border-[#32434d] px-3.5 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none focus:border-[#00a884] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="username" className="block text-xs font-medium text-[#aebac1] mb-1.5">
                  Username Unik
                </label>
                <input
                  id="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                  }
                  placeholder="contoh: budi_s"
                  className="w-full rounded-xl bg-[#2a3942] border border-[#32434d] px-3.5 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none focus:border-[#00a884] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-medium text-[#aebac1] mb-1.5">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl bg-[#2a3942] border border-[#32434d] px-3.5 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none focus:border-[#00a884] transition-colors"
                />
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="identifier" className="block text-xs font-medium text-[#aebac1] mb-1.5">
                Email atau Username
              </label>
              <input
                id="identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="nama@email.com atau budi_s"
                className="w-full rounded-xl bg-[#2a3942] border border-[#32434d] px-3.5 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none focus:border-[#00a884] transition-colors"
              />
            </div>
          )}

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#aebac1] mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-xl bg-[#2a3942] border border-[#32434d] px-3.5 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none focus:border-[#00a884] transition-colors"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#00a884] hover:bg-[#06cf9c] disabled:opacity-60 text-[#0b141a] font-semibold py-2.5 text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isRegister ? "Daftar & Langsung Masuk" : "Masuk"}
          </button>
        </form>

        <p className="text-center text-sm text-[#8696a0] mt-6">
          {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="text-[#00a884] hover:underline font-medium"
          >
            {isRegister ? "Masuk di sini" : "Daftar gratis"}
          </Link>
        </p>
      </div>
    </main>
  );
}
