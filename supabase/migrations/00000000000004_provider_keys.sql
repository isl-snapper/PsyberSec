-- PsyberSec: stores each user's own LLM provider API keys (Gemini, OpenRouter),
-- encrypted at rest by the application (see src/providers/provider-keys.service.ts).
-- This table is never read by the browser's publishable key — only Nest's
-- secret-key admin client touches it, so no permissive policy is defined.

create table public.provider_keys (
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null, -- 'gemini' | 'openrouter'
  encrypted_key text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

alter table public.provider_keys enable row level security;
-- Intentionally no policy: publishable key reads nothing from this table.
