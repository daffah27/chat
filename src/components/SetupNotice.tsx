import React from "react";
import { Database, ExternalLink, KeyRound, Terminal } from "lucide-react";

export function SetupNotice() {
  return (
    <main className="h-[100dvh] w-full overflow-y-auto bg-[#0b141a] text-[#e9edef] flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-2xl border border-[#222e35] bg-[#111b21] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-12 w-12 rounded-2xl bg-[#00a884]/15 border border-[#00a884]/30 flex items-center justify-center text-[#00a884]">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Hubungkan Supabase dulu</h1>
            <p className="text-sm text-[#8696a0]">
              Aplikasi chat Ngobrol sudah siap dipakai, tinggal hubungkan database gratisnya.
            </p>
          </div>
        </div>

        <ol className="space-y-4 mt-6 text-sm text-[#d1d7db]">
          <li className="rounded-xl bg-[#202c33]/70 p-4 border border-[#2a3942]">
            <div className="flex items-center gap-2 font-medium text-[#00a884] mb-1">
              <ExternalLink className="w-4 h-4" />
              1. Buat proyek gratis di Supabase
            </div>
            <p className="text-[#aebac1]">
              Daftar/login di <span className="text-[#e9edef] font-medium">supabase.com</span>, buat project baru, lalu buka menu{" "}
              <span className="text-[#e9edef] font-medium">SQL Editor</span> dan jalankan seluruh isi file{" "}
              <code className="px-1.5 py-0.5 rounded bg-[#0b141a] text-[#06cf9c]">supabase/schema.sql</code>.
            </p>
          </li>

          <li className="rounded-xl bg-[#202c33]/70 p-4 border border-[#2a3942]">
            <div className="flex items-center gap-2 font-medium text-[#00a884] mb-1">
              <KeyRound className="w-4 h-4" />
              2. Isi Environment Variables
            </div>
            <p className="text-[#aebac1] mb-2">
              Salin <code className="px-1.5 py-0.5 rounded bg-[#0b141a] text-[#06cf9c]">.env.example</code> menjadi{" "}
              <code className="px-1.5 py-0.5 rounded bg-[#0b141a] text-[#06cf9c]">.env.local</code>, lalu isi nilai dari{" "}
              <span className="text-[#e9edef]">Project Settings → API</span>:
            </p>
            <pre className="text-xs bg-[#0b141a] border border-[#222e35] rounded-lg p-3 overflow-x-auto text-[#06cf9c]">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...`}
            </pre>
          </li>

          <li className="rounded-xl bg-[#202c33]/70 p-4 border border-[#2a3942]">
            <div className="flex items-center gap-2 font-medium text-[#00a884] mb-1">
              <Terminal className="w-4 h-4" />
              3. Restart server / Deploy ke Vercel
            </div>
            <p className="text-[#aebac1]">
              Jalankan ulang <code className="px-1.5 py-0.5 rounded bg-[#0b141a] text-[#06cf9c]">npm run dev</code> di lokal, atau
              tambahkan kedua variabel tersebut di <span className="text-[#e9edef]">Vercel → Project Settings → Environment Variables</span>.
            </p>
          </li>
        </ol>

        <p className="mt-5 text-xs text-[#8696a0] text-center">
          Tips: Untuk kemudahan testing awal, di Supabase → Authentication → Providers → Email, Anda bisa menonaktifkan{" "}
          <span className="text-[#d1d7db]">Confirm email</span> agar akun baru bisa langsung login.
        </p>
      </div>
    </main>
  );
}
