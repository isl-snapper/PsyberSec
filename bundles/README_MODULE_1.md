# PsyberSec — Module 1: Foundation

This module is the shared base every other module (2-5) builds on. Nothing in
modules 2-5 should create its own Supabase client, its own Drizzle connection,
or its own auth verification — they all import from here.

## What's in this module

- NestJS app skeleton, config loading (`src/config/app.config.ts`)
- Supabase Auth verification via JWKS (`src/supabase/supabase-auth.strategy.ts`)
  — this is what makes email/password, Google OAuth, and any other Supabase
  login method all "just work" on the backend identically, since they all
  produce the same kind of access token.
- `SupabaseService` — the one place a Supabase client is constructed, with
  the `admin` vs `forUser()` distinction documented in that file. Read that
  file's comments before writing any new route in later modules.
- Drizzle ORM wired to the same Postgres database, with `RowLevelSecurity`
  available for queries that need Postgres to enforce ownership itself.
- Shared DB tables: `profiles` (auto-created on signup via a Postgres
  trigger), `scan_history` (used by modules 2-4's detectors), `subscriptions`
  (written only by Module 5's Stripe webhook).
- Shared utilities: `hashing.util.ts` (file hashing + password hashing — two
  different functions, do not mix them up), `rate-limit.guard.ts` (in-memory
  per-user/IP rate limiting).

## Setup steps (run these in order)

1. `npm install`
2. Install the Supabase CLI, then `npx supabase init` and `npx supabase start`
   (needs Docker running locally).
3. Copy `.env.example` to `.env` and fill in the values `npx supabase status -o env`
   prints.
4. `npx supabase db reset` — applies every migration in `supabase/migrations/`,
   including the ones in this module.
5. `npx supabase gen types typescript --local > src/supabase/database.types.ts`
   — replaces the placeholder in that file with real generated types.
6. In the Supabase Studio (local, usually http://127.0.0.1:54323), enable the
   Google provider under Authentication > Providers if you want Google
   sign-in working locally too — needs a Google Cloud OAuth client ID/secret
   first (see Supabase's own Google sign-in guide for that part; it's
   frontend + dashboard config, no backend code needed here).
7. `npm run start:dev`
8. Visit `http://localhost:3000/health` — should return `{"status":"ok",...}`
   with no auth needed.
9. To test the authenticated route, sign a user up via the Supabase client
   from the frontend, grab their access token, and call
   `GET /me` with `Authorization: Bearer <token>` — should return that
   user's id/email.

## Run the app with Docker Desktop

Supabase Local runs in Docker through the Supabase CLI. The API container uses
Docker Desktop host networking to reach the local Supabase ports on loopback.
Enable **Settings → Resources → Network → Enable host networking** in Docker
Desktop before starting Compose.

1. Install Docker Desktop and wait until its engine is running.
2. In the project root, run `npx supabase init` once, then `npx supabase start`.
   The first start downloads the local Supabase service images and applies the
   migrations in `supabase/migrations/`.
3. Copy `.env.example` to `.env`. Use `npx supabase status -o env` to fill in
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and
   `DATABASE_URL`. Also copy the publishable key into
   `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Run `docker compose up --build` from the project root.
5. Open `http://localhost:4173`. The API health endpoint is
   `http://localhost:3000/health`.

The API uses `127.0.0.1` for Supabase so the JWT verifier can enforce its
loopback-only HTTP JWKS rule. The frontend uses `127.0.0.1` because it runs in
the host browser. Stop the app containers with `docker compose down`; stop
Supabase with `npx supabase stop`.

## What's deliberately NOT here (by design, see GUARD_PROJECT_SPEC.md)

- No hosting/deployment config — this project runs locally only.
- No CI/CD.
- Stripe webhook handling itself lives in Module 5, not here — this module
  only defines the `subscriptions` table it writes to.
- pgvector extension is enabled here (migration 00000000000001) because
  every RAG-based module (2) needs it, but the actual vector-column tables
  belong in Module 2's own migration, not this one.

## Known constraints to keep in mind for later modules

- `rate-limit.guard.ts` is in-memory and per-process only — fine for this
  project's local-only scope, documented in that file's comments as a gap
  that WOULD matter if this were ever deployed across multiple instances.
- Drizzle queries against `src/database/schema.ts` tables do NOT automatically
  respect row level security. Either filter explicitly by `userId`, or go
  through `RowLevelSecurity.asUser()`. Forgetting this is the most likely
  source of a "user A can see user B's data" bug in later modules.
