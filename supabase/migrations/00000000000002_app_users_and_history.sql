-- PsyberSec: app-level profile table + shared scan history table.
-- auth.users is managed entirely by Supabase Auth — we never create our own users table,
-- we only extend it with a profile row keyed on the same id.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  plan text not null default 'free',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users manage their own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- A profile row is created automatically whenever a new auth.users row appears.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Shared scan history table used by every detector module (2, 3, 4).
-- feature_type distinguishes which page the scan came from.
create table public.scan_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  feature_type text not null, -- 'scam_message' | 'code_vuln' | 'job_offer' | 'file_safety'
  input_summary text not null, -- short, non-sensitive summary (never the full raw content)
  risk_level text not null,    -- 'safe' | 'suspicious' | 'dangerous'
  explanation text not null,
  created_at timestamptz not null default now()
);

alter table public.scan_history enable row level security;

create policy "Users manage their own scan history" on public.scan_history
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index scan_history_user_id_idx on public.scan_history (user_id, created_at desc);
