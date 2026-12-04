-- Matches the per-user latest-observations query, which orders by observed_at
-- across all SSIDs (the older user/ssid index cannot serve that ordering).
create index wifi_observations_user_observed_at_idx
  on public.wifi_observations (user_id, observed_at desc);
