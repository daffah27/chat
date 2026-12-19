# Ngobrol — Web Chat Realtime Mirip WhatsApp

Aplikasi chat pribadi mirip WhatsApp yang dibangun menggunakan **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, dan **Supabase (Auth, PostgreSQL, Realtime)**. Siap di-deploy gratis ke **Vercel** dan dihubungkan ke domain sendiri.

## Fitur Utama
- Login & Daftar akun (Email, Password, Nama Lengkap, Username unik)
- Daftar kontak & pencarian pengguna lain untuk memulai chat 1-on-1
- Pesan **realtime** antar perangkat (HP & PC) lewat Supabase Realtime
- Indikator **online/offline** & **sedang mengetik...**
- Centang satu / centang dua biru (status pesan sudah dibaca)
- Badge jumlah pesan belum dibaca & pemisah tanggal (*Hari ini*, *Kemarin*, dll.)
- Emoji picker cepat
- Toggle **Dark Mode / Light Mode**
- Tampilan responsif (split-pane di desktop, full-screen di mobile)
- Halaman panduan otomatis jika environment variable Supabase belum diisi

---

## 1. Setup Database Supabase (Gratis)

1. Buka [supabase.com](https://supabase.com) lalu buat proyek baru (pilih paket **Free**).
2. Setelah proyek siap, buka menu **SQL Editor → New Query**.
3. Salin seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql), paste ke editor, lalu klik **Run**.
4. *(Opsional untuk testing cepat)* Buka **Authentication → Providers → Email**, lalu matikan **Confirm email** supaya akun yang baru mendaftar bisa langsung login tanpa verifikasi email.
5. Buka **Project Settings → API**, lalu catat:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **anon public key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)

---

## 2. Jalankan di Komputer Lokal

1. Salin `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di `.env.local`.
3. Jalankan server development:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000`. Coba daftar 2 akun berbeda (misalnya 1 di tab normal, 1 di Incognito) untuk mengetes chat realtime.

---

## 3. Deploy Gratis ke Vercel + Custom Domain

1. Upload proyek ini ke repository **GitHub** (private atau public).
2. Buka [vercel.com](https://vercel.com), klik **Add New → Project**, lalu import repository GitHub tadi.
3. Di bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy**.
5. Untuk memasang domain sendiri: buka **Vercel Project → Settings → Domains**, masukkan domain Anda, lalu ikuti petunjuk record DNS (`A` / `CNAME`) di penyedia domain Anda.
6. Di **Supabase → Authentication → URL Configuration**, tambahkan domain Anda (misal `https://chat.domainanda.com`) pada **Site URL** dan **Redirect URLs**.
