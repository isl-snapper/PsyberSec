-- PsyberSec: zero-knowledge password vault and TOTP secret storage. Every
-- sensitive field here is application-layer encrypted BEFORE it reaches
-- Postgres (see src/vault/vault-crypto.service.ts) — row level security is
-- still enabled as defense-in-depth, but the real protection is that even
-- someone with raw database access sees only ciphertext for usernames,
-- passwords, notes, and TOTP secrets.

create table public.vault_meta (
  user_id uuid primary key references auth.users (id) on delete cascade,
  salt_base64 text not null,
  verifier text not null,
  created_at timestamptz not null default now()
);

alter table public.vault_meta enable row level security;

create policy "Users manage their own vault meta" on public.vault_meta
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table public.vault_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  encrypted_username text not null,
  encrypted_password text not null,
  encrypted_notes text,
  created_at timestamptz not null default now()
);

alter table public.vault_entries enable row level security;

create policy "Users manage their own vault entries" on public.vault_entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index vault_entries_user_id_idx on public.vault_entries (user_id);

create table public.totp_secrets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_label text not null,
  encrypted_secret text not null,
  created_at timestamptz not null default now()
);

alter table public.totp_secrets enable row level security;

create policy "Users manage their own totp secrets" on public.totp_secrets
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index totp_secrets_user_id_idx on public.totp_secrets (user_id);
