-- =====================================================================
-- SKEMA CUSTOM AUTH (TANPA SUPABASE AUTH / BEBAS RATE LIMIT EMAIL)
-- =====================================================================
-- Cara pakai:
-- 1. Buka Supabase Dashboard -> SQL Editor -> New Query
-- 2. Paste seluruh isi file ini, lalu klik "Run"
-- Aman dijalankan baik pada database BARU maupun yang SUDAH ADA.
-- =====================================================================

-- Hapus trigger lama dari Supabase Auth (jika ada)
drop trigger if exists on_auth_user_created on auth.users;

-- 1. Tabel Profil Pengguna (mandiri, tanpa ketergantungan auth.users)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  username text unique not null,
  full_name text not null,
  password_hash text,
  avatar_url text,
  bio text default 'Hai! Saya menggunakan Ngobrol.',
  created_at timestamptz not null default now()
);

-- Jika tabel profiles sudah ada dari schema sebelumnya:
-- lepas foreign key ke auth.users dan tambahkan kolom password_hash
alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles alter column id set default gen_random_uuid();
alter table public.profiles add column if not exists password_hash text;

-- 2. Tabel Percakapan
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Tabel Anggota Percakapan
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

-- 4. Tabel Pesan
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists idx_conversation_members_user_id on public.conversation_members (user_id);
create index if not exists idx_messages_conversation_created on public.messages (conversation_id, created_at desc);
create index if not exists idx_messages_unread on public.messages (conversation_id, read_at) where read_at is null;

-- Trigger: otomatis perbarui updated_at percakapan setiap ada pesan baru
create or replace function public.handle_new_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set updated_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists on_message_inserted on public.messages;
create trigger on_message_inserted
  after insert on public.messages
  for each row execute function public.handle_new_message();

-- RPC baru: Ambil atau buat percakapan 1-lawan-1 tanpa bergantung auth.uid()
drop function if exists public.get_or_create_direct_conversation(uuid);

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
  where cm1.user_id = p_current_user_id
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

  insert into public.conversations default values
  returning id into new_conv_id;

  insert into public.conversation_members (conversation_id, user_id)
  values
    (new_conv_id, p_current_user_id),
    (new_conv_id, p_other_user_id);

  return new_conv_id;
end;
$$;

grant execute on function public.get_or_create_direct_conversation(uuid, uuid) to anon, authenticated;

-- =====================================================================
-- ROW LEVEL SECURITY (untuk Custom Auth + Supabase Realtime)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

-- Hapus policy lama jika ada
drop policy if exists "Authenticated users can view profiles" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Allow custom auth read profiles" on public.profiles;
drop policy if exists "Allow custom auth register profiles" on public.profiles;

drop policy if exists "Members can view conversations" on public.conversations;
drop policy if exists "Allow custom auth conversations" on public.conversations;

drop policy if exists "Members can view conversation members" on public.conversation_members;
drop policy if exists "Allow custom auth conversation members" on public.conversation_members;

drop policy if exists "Members can view messages" on public.messages;
drop policy if exists "Members can send messages" on public.messages;
drop policy if exists "Recipients can mark messages as read" on public.messages;
drop policy if exists "Allow custom auth messages select" on public.messages;
drop policy if exists "Allow custom auth messages insert" on public.messages;
drop policy if exists "Allow custom auth messages update" on public.messages;

-- Policies baru (anon & authenticated agar Realtime dan query klien tetap jalan)
create policy "Allow custom auth read profiles"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Allow custom auth register profiles"
  on public.profiles for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow custom auth update profiles" on public.profiles;
create policy "Allow custom auth update profiles"
  on public.profiles for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "Allow custom auth conversations"
  on public.conversations for select
  to anon, authenticated
  using (true);

create policy "Allow custom auth conversation members"
  on public.conversation_members for select
  to anon, authenticated
  using (true);

create policy "Allow custom auth messages select"
  on public.messages for select
  to anon, authenticated
  using (true);

create policy "Allow custom auth messages insert"
  on public.messages for insert
  to anon, authenticated
  with check (true);

create policy "Allow custom auth messages update"
  on public.messages for update
  to anon, authenticated
  using (true)
  with check (true);

-- Aktifkan Realtime (abaikan error jika tabel sudah terdaftar di publication)
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.conversations;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.conversation_members;
exception when duplicate_object then null;
end $$;
