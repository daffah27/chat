-- =====================================================================
-- MIGRASI EDIT ANGGOTA GRUP & NAMA GRUP UNTUK "NGOBROL"
-- Cara pakai:
-- 1. Buka Supabase Dashboard -> SQL Editor -> New Query
-- 2. Paste seluruh isi file ini, lalu klik "Run"
-- =====================================================================

-- 1. Tambah satu atau beberapa anggota ke grup
create or replace function public.add_group_members(
  p_conversation_id uuid,
  p_member_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  member_id uuid;
begin
  if not exists (
    select 1 from public.conversations
    where id = p_conversation_id and coalesce(is_group, false) = true
  ) then
    raise exception 'Grup tidak ditemukan';
  end if;

  if p_member_ids is null or array_length(p_member_ids, 1) is null then
    return;
  end if;

  foreach member_id in array p_member_ids
  loop
    if member_id is not null and exists (select 1 from public.profiles where id = member_id) then
      insert into public.conversation_members (conversation_id, user_id)
      values (p_conversation_id, member_id)
      on conflict (conversation_id, user_id) do nothing;
    end if;
  end loop;

  update public.conversations
  set updated_at = now()
  where id = p_conversation_id;
end;
$$;

grant execute on function public.add_group_members(uuid, uuid[]) to anon, authenticated;

-- 2. Hapus anggota dari grup (atau keluar dari grup)
create or replace function public.remove_group_member(
  p_conversation_id uuid,
  p_member_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.conversations
    where id = p_conversation_id and coalesce(is_group, false) = true
  ) then
    raise exception 'Grup tidak ditemukan';
  end if;

  delete from public.conversation_members
  where conversation_id = p_conversation_id
    and user_id = p_member_id;

  update public.conversations
  set updated_at = now()
  where id = p_conversation_id;
end;
$$;

grant execute on function public.remove_group_member(uuid, uuid) to anon, authenticated;

-- 3. Ubah nama grup
create or replace function public.rename_group_conversation(
  p_conversation_id uuid,
  p_name text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_name text := trim(coalesce(p_name, ''));
begin
  if char_length(clean_name) < 2 then
    raise exception 'Nama grup minimal 2 karakter';
  end if;

  update public.conversations
  set name = clean_name, updated_at = now()
  where id = p_conversation_id
    and coalesce(is_group, false) = true;
end;
$$;

grant execute on function public.rename_group_conversation(uuid, text) to anon, authenticated;
