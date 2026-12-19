-- =====================================================================
-- MIGRASI FITUR CHAT GRUP UNTUK "NGOBROL"
-- Cara pakai:
-- 1. Buka Supabase Dashboard -> SQL Editor -> New Query
-- 2. Paste seluruh isi file ini, lalu klik "Run"
-- Aman dijalankan tanpa menghapus chat 1-on-1 yang sudah ada.
-- =====================================================================

-- 1. Tambahkan kolom grup pada tabel conversations
alter table public.conversations
  add column if not exists is_group boolean not null default false,
  add column if not exists name text,
  add column if not exists avatar_url text,
  add column if not exists created_by uuid references public.profiles (id) on delete set null;

-- 2. Perbarui RPC chat 1-on-1 agar tidak pernah tertukar dengan grup 2 orang
create or replace function public.get_or_create_direct_conversation(
  p_current_user_id uuid,
  p_other_user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_conv_id uuid;
  new_conv_id uuid;
begin
  if p_current_user_id is null or p_other_user_id is null or p_current_user_id = p_other_user_id then
    raise exception 'Target kontak tidak valid';
  end if;

  if not exists (select 1 from public.profiles where id = p_current_user_id)
     or not exists (select 1 from public.profiles where id = p_other_user_id) then
    raise exception 'Pengguna tidak ditemukan';
  end if;

  select cm1.conversation_id
  into existing_conv_id
  from public.conversation_members cm1
  join public.conversation_members cm2
    on cm1.conversation_id = cm2.conversation_id
  join public.conversations c
    on c.id = cm1.conversation_id
  where coalesce(c.is_group, false) = false
    and cm1.user_id = p_current_user_id
    and cm2.user_id = p_other_user_id
    and (
      select count(*)
      from public.conversation_members cm3
      where cm3.conversation_id = cm1.conversation_id
    ) = 2
  limit 1;

  if existing_conv_id is not null then
    return existing_conv_id;
  end if;

  insert into public.conversations (is_group)
  values (false)
  returning id into new_conv_id;

  insert into public.conversation_members (conversation_id, user_id)
  values
    (new_conv_id, p_current_user_id),
    (new_conv_id, p_other_user_id);

  return new_conv_id;
end;
$$;

grant execute on function public.get_or_create_direct_conversation(uuid, uuid) to anon, authenticated;

-- 3. RPC baru untuk membuat chat grup
create or replace function public.create_group_conversation(
  p_creator_id uuid,
  p_name text,
  p_member_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_name text := trim(coalesce(p_name, ''));
  new_conv_id uuid;
  member_id uuid;
begin
  if p_creator_id is null or not exists (select 1 from public.profiles where id = p_creator_id) then
    raise exception 'Pembuat grup tidak valid';
  end if;

  if char_length(clean_name) < 2 then
    raise exception 'Nama grup minimal 2 karakter';
  end if;

  if p_member_ids is null or array_length(p_member_ids, 1) is null then
    raise exception 'Pilih minimal 1 anggota lain';
  end if;

  insert into public.conversations (is_group, name, created_by)
  values (true, clean_name, p_creator_id)
  returning id into new_conv_id;

  -- Tambahkan pembuat grup
  insert into public.conversation_members (conversation_id, user_id)
  values (new_conv_id, p_creator_id)
  on conflict (conversation_id, user_id) do nothing;

  -- Tambahkan anggota lain (hanya yang valid di profiles)
  foreach member_id in array p_member_ids
  loop
    if member_id is not null
       and member_id <> p_creator_id
       and exists (select 1 from public.profiles where id = member_id) then
      insert into public.conversation_members (conversation_id, user_id)
      values (new_conv_id, member_id)
      on conflict (conversation_id, user_id) do nothing;
    end if;
  end loop;

  return new_conv_id;
end;
$$;

grant execute on function public.create_group_conversation(uuid, text, uuid[]) to anon, authenticated;
