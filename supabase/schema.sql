-- ============================================================
-- NEXUS · Skema Supabase. Jalankan SEKALI di SQL Editor.
-- ============================================================
create extension if not exists pgcrypto;

-- ---------- Admin ----------
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;  -- tanpa policy: tidak bisa diakses lewat API

create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable
as $$ select exists (select 1 from public.admins where user_id = auth.uid()); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- Konten (FR-03, FR-04, FR-05, FR-09, FR-13) ----------
create table public.profile (
  id int primary key default 1 check (id = 1),
  full_name text not null default '',
  headline text not null default '',
  bio text not null default '',
  email text, location text, avatar_url text, cv_url text,
  updated_at timestamptz not null default now()
);

create table public.entries (  -- pendidikan, pengalaman, sertifikat
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('education','experience','certificate')),
  title text not null, org text not null default '', period text not null default '',
  description text not null default '', sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  category text not null, name text not null,
  level int not null default 3 check (level between 1 and 5),
  sort_order int not null default 0, created_at timestamptz not null default now()
);

create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null, url text not null, sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null, summary text not null default '', description text not null default '',
  category text not null default 'Web',
  tech text[] not null default '{}',
  github_url text, demo_url text, cover_url text,
  featured boolean not null default false, published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger projects_touch before update on public.projects for each row execute function public.touch_updated_at();
create trigger profile_touch before update on public.profile for each row execute function public.touch_updated_at();

-- ---------- Komunikasi (FR-07, FR-08) ----------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 120),
  subject text check (char_length(subject) <= 120),
  message text not null check (char_length(message) between 10 and 2000),
  status text not null default 'new' check (status in ('new','read','archived')),
  created_at timestamptz not null default now()
);
create table public.guestbook (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  comment text not null check (char_length(comment) between 3 and 500),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create table public.page_views (  -- FR-16 analitik dasar
  id bigint generated always as identity primary key,
  path text not null check (char_length(path) <= 200), referrer text,
  created_at timestamptz not null default now()
);

-- ---------- Anti-spam di level database (NFR-04) ----------
create or replace function public.limit_inserts() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  execute format('select count(*) from public.%I where created_at > now() - interval ''1 hour''', tg_table_name) into n;
  if n >= tg_argv[0]::int then raise exception 'Terlalu banyak kiriman, coba lagi nanti.'; end if;
  if tg_table_name = 'messages' then
    select count(*) into n from public.messages where lower(email) = lower(new.email) and created_at > now() - interval '1 hour';
    if n >= 3 then raise exception 'Terlalu banyak pesan dari email ini, coba lagi nanti.'; end if;
  end if;
  return new;
end $$;
create trigger messages_limit  before insert on public.messages  for each row execute function public.limit_inserts(60);
create trigger guestbook_limit before insert on public.guestbook for each row execute function public.limit_inserts(30);

-- ---------- Row Level Security ----------
do $$ declare t text; begin
  foreach t in array array['profile','entries','skills','social_links'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "public read" on public.%I for select using (true)', t);
    execute format('create policy "admin write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

alter table public.projects enable row level security;
create policy "public read published" on public.projects for select using (published);
create policy "admin all" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.messages enable row level security;
create policy "anyone can send" on public.messages for insert to anon, authenticated with check (status = 'new');
create policy "admin all" on public.messages for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.guestbook enable row level security;
create policy "public read approved" on public.guestbook for select using (status = 'approved');
create policy "anyone can comment" on public.guestbook for insert to anon, authenticated with check (status = 'pending');
create policy "admin all" on public.guestbook for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.page_views enable row level security;
create policy "anyone can log" on public.page_views for insert to anon, authenticated with check (true);
create policy "admin read" on public.page_views for select to authenticated using (public.is_admin());

-- ---------- Storage: bucket publik "portfolio" (gambar proyek, avatar, CV) ----------
insert into storage.buckets (id, name, public) values ('portfolio', 'portfolio', true) on conflict (id) do nothing;
create policy "portfolio public read" on storage.objects for select using (bucket_id = 'portfolio');
create policy "portfolio admin write" on storage.objects for all to authenticated
  using (bucket_id = 'portfolio' and public.is_admin()) with check (bucket_id = 'portfolio' and public.is_admin());
