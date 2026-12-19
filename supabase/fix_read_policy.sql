-- =====================================================================
-- PERBAIKI STATUS "SUDAH DIBACA" AGAR 100% TERSIMPAN DI DATABASE
-- Jalankan 1x di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =====================================================================

-- 1. Hapus policy lama yang memakai auth.uid() (penyebab utama UPDATE gagal!)
drop policy if exists "Recipients can mark messages as read" on public.messages;
drop policy if exists "Allow custom auth messages update" on public.messages;

-- 2. Izinkan update read_at untuk custom auth
create policy "Allow custom auth messages update"
  on public.messages for update
  to anon, authenticated
  using (true)
  with check (true);

-- 3. Buat fungsi RPC security definer agar UPDATE read_at tidak pernah terblokir RLS
create or replace function public.mark_messages_read(
  p_conversation_id uuid,
  p_reader_id uuid
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  update public.messages
  set read_at = now()
  where conversation_id = p_conversation_id
    and sender_id <> p_reader_id
    and read_at is null;

  get diagnostics affected = row_count;
  return affected;
end;
$$;

grant execute on function public.mark_messages_read(uuid, uuid) to anon, authenticated;

-- 4. Bersihkan pesan lama yang telanjur nyangkut read_at = null (opsional)
update public.messages
set read_at = now()
where read_at is null;
