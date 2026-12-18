-- PsyberSec: Stripe subscription state, written only by the server (webhook), never by the browser.
-- No policy is intentionally created here — row level security with zero policies means the
-- publishable key (used by the browser) reads nothing from this table. Only the secret key can.

create table public.subscriptions (
  stripe_customer text primary key,
  user_id uuid references auth.users (id) on delete set null,
  active boolean not null default false,
  expires_at timestamptz
);

alter table public.subscriptions enable row level security;
