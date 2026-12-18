# PsyberSec

PsyberSec is a local-first cyber safety application built with React, TypeScript, Vite, NestJS, PostgreSQL, and Supabase. It brings together tools for checking suspicious messages, code, job offers, and files, plus Wi-Fi safety, metadata cleaning, a password vault with TOTP, reconnaissance lookups, and a safer browsing experience.

This repository is a learning project. Some features depend on local services or external providers, and may need configuration before they work. For hosted deployment on Vercel, Railway, and Supabase, see [DEPLOYMENT.md](DEPLOYMENT.md).

See [SETUP.md](SETUP.md) for separate frontend and backend instructions, including local Vite, frontend-only Docker, and full Docker Compose options.

## Hosted and local use

The hosted web version omits Wi-Fi Safety and Speed Test because the remote backend cannot inspect your device or measure its connection. The hosted vault sends the master password to the backend for encryption and decryption. Use dummy credentials in the demo.

To run the same web app on your own computer, follow [SETUP.md](SETUP.md) and start both Vite and NestJS on localhost. Wi-Fi Safety and Speed Test are available locally, subject to operating system support. Vault processing then stays on your local backend. Database storage can still be hosted if you configure Supabase that way.

## Requirements

- Node.js `>=22.12.0`
- npm
- Docker, if you want to run the local Supabase stack
- Supabase CLI, if you want to use local Supabase

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env` instead. Replace the placeholder values for any services or features you plan to use. Keep `.env` private; it is excluded from Git.

3. For local Supabase, start the stack in a separate terminal:

   ```bash
   npx supabase start
   ```

   Copy the local values reported by Supabase into `.env` as needed. The repository also provides `npm run supabase:start:lean` to start a reduced local stack.

4. Start the frontend:

   ```bash
   npm run dev
   ```

5. In another terminal, start the API when using backend features:

   ```bash
   npm run backend:dev
   ```

The frontend runs on Vite's local development server (typically `http://localhost:5173`); the API defaults to port `3000`. Local Supabase uses the ports shown by `npx supabase status`.

## Environment variables

`.env.example` lists the supported variables and safe placeholders. The frontend reads the `VITE_*` variables; backend-only credentials must stay server-side. Configure only the integrations you need, such as Supabase/PostgreSQL, Stripe test mode, or the optional corpus seeding key. Never commit real credentials or production secrets.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite frontend |
| `npm run backend:dev` | Start the NestJS API in watch mode |
| `npm run build:frontend` | Type-check and build the frontend |
| `npm run build:backend` | Build the API |
| `npm run build` | Build frontend and API |
| `npm run db:generate` | Generate database migrations from the Drizzle schema |
| `npm run db:push` | Push the Drizzle schema to the configured database |
| `npm run db:studio` | Open Drizzle Studio |

## Repository layout

- `src/` — React app and NestJS API modules
- `public/` — static frontend assets
- `supabase/` — local Supabase configuration and database migrations
- `scripts/` — administrative utilities, including optional corpus seeding

