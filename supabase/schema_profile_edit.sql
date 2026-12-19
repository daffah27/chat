-- =====================================================================
-- IZINKAN UPDATE PROFIL UNTUK CUSTOM AUTH
-- Jalankan 1x di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =====================================================================

drop policy if exists "Allow custom auth update profiles" on public.profiles;
create policy "Allow custom auth update profiles"
  on public.profiles for update
  to anon, authenticated
  using (true)
  with check (true);
