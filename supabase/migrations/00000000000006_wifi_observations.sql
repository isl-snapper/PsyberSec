-- PsyberSec: local history of networks the user has connected to, used only
-- for the security-downgrade check (src/wifi/wifi-history.service.ts).
-- This is network METADATA (SSID, BSSID, security type), not scanned
-- content — distinct from the local-first principle governing scanned
-- messages/files/code, which concerns private CONTENT, not network names.

create table public.wifi_observations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ssid text not null,
  bssid text,
  security text not null,
  observed_at timestamptz not null default now()
);

alter table public.wifi_observations enable row level security;

create policy "Users manage their own wifi history" on public.wifi_observations
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index wifi_observations_user_ssid_idx on public.wifi_observations (user_id, ssid, observed_at desc);
