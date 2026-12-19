-- =====================================================================
-- SKEMA DATABASE SUPABASE UNTUK APLIKASI CHAT "NGOBROL" (MIRIP WHATSAPP)
-- Cara pakai:
-- 1. Buka Supabase Dashboard -> SQL Editor -> New Query
-- 2. Paste seluruh isi file ini, lalu klik "Run"
-- =====================================================================

-- 1. Tabel Profil Pengguna
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  username text unique not null,
  full_name text not null,
  avatar_url text,
  bio text default 'Hai! Saya menggunakan Ngobrol.',
  created_at timestamptz not null default now()
);

-- 2. Tabel Percakapan (Room Chat)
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

-- Indeks untuk performa query yang cepat
create index if not exists idx_conversation_members_user_id on public.conversation_members (user_id);
create index if not exists idx_messages_conversation_created on public.messages (conversation_id, created_at desc);
create index if not exists idx_messages_unread on public.messages (conversation_id, read_at) where read_at is null;

-- =====================================================================
-- FUNGSI BANTU & TRIGGER
-- =====================================================================

-- Cek apakah user saat ini adalah anggota suatu percakapan (menghindari rekursi RLS)
create or replace function public.is_conversation_member(conv_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.conversation_members
    where conversation_id = conv_id
      and user_id = auth.uid()
  );
$$;

-- Otomatis buat baris di public.profiles saat user baru daftar lewat Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
  display_name text;
begin
  display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(new.email, '@', 1)
  );

  base_username := lower(regexp_replace(
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'username'), ''), split_part(new.email, '@', 1)),
    '[^a-z0-9_]',
    '',
    'g'
  ));

  if char_length(base_username) < 3 then
    base_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  final_username := base_username;

  -- Jika username sudah dipakai, tambahkan 4 karakter unik dari id
  if exists (select 1 from public.profiles where username = final_username) then
    final_username := base_username || '_' || substr(replace(new.id::text, '-', ''), 1, 4);
  end if;

  insert into public.profiles (id, email, username, full_name, avatar_url)
  values (
    new.id,
    new.email,
    final_username,
    display_name,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Otomatis perbarui updated_at percakapan setiap ada pesan baru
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

-- RPC: Ambil atau buat percakapan 1-lawan-1 (mencegah room duplikat)
create or replace function public.get_or_create_direct_conversation(other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_uid uuid := auth.uid();
  existing_conv_id uuid;
  new_conv_id uuid;
begin
  if current_uid is null then
    raise exception 'Anda harus login terlebih dahulu';
  end if;

  if other_user_id is null or other_user_id = current_uid then
    raise exception 'Target kontak tidak valid';
  end if;

  if not exists (select 1 from public.profiles where id = other_user_id) then
    raise exception 'Pengguna tidak ditemukan';
  end if;

  -- Cari percakapan 1-on-1 yang sudah ada antara current_uid dan other_user_id
  select cm1.conversation_id
  into existing_conv_id
  from public.conversation_members cm1
  join public.conversation_members cm2
    on cm1.conversation_id = cm2.conversation_id
  where cm1.user_id = current_uid
    and cm2.user_id = other_user_id
    and (
      select count(*)
      from public.conversation_members cm3
      where cm3.conversation_id = cm1.conversation_id
    ) = 2
  limit 1;

  if existing_conv_id is not null then
    return existing_conv_id;
  end if;

  -- Jika belum ada, buat percakapan baru
  insert into public.conversations default values
  returning id into new_conv_id;

  insert into public.conversation_members (conversation_id, user_id)
  values
    (new_conv_id, current_uid),
    (new_conv_id, other_user_id);

  return new_conv_id;
end;
$$;

grant execute on function public.get_or_create_direct_conversation(uuid) to authenticated;

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

-- Policies: profiles
drop policy if exists "Authenticated users can view profiles" on public.profiles;
create policy "Authenticated users can view profiles"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Policies: conversations
drop policy if exists "Members can view conversations" on public.conversations;
create policy "Members can view conversations"
  on public.conversations for select
  to authenticated
  using (public.is_conversation_member(id));

-- Policies: conversation_members
drop policy if exists "Members can view conversation members" on public.conversation_members;
create policy "Members can view conversation members"
  on public.conversation_members for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

-- Policies: messages
drop policy if exists "Members can view messages" on public.messages;
create policy "Members can view messages"
  on public.messages for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

drop policy if exists "Members can send messages" on public.messages;
create policy "Members can send messages"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

drop policy if exists "Recipients can mark messages as read" on public.messages;
create policy "Recipients can mark messages as read"
  on public.messages for update
  to authenticated
  using (
    public.is_conversation_member(conversation_id)
    and sender_id <> auth.uid()
  )
  with check (
    public.is_conversation_member(conversation_id)
    and sender_id <> auth.uid()
  );

-- =====================================================================
-- AKTIFKAN SUPABASE REALTIME
-- =====================================================================

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;
alter publication supabase_realtime add table public.conversation_members;
