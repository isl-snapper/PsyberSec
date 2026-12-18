# Setup

## Local web version

Run both the Vite frontend and NestJS backend on your computer for Wi-Fi Safety, Speed Test, and local vault processing. Set `VITE_API_BASE_URL=http://localhost:3000` and `WEB_ORIGIN=http://localhost:5173` in your local `.env`. Configure Supabase as described below, then run `npm run dev` and `npm run backend:dev` in separate terminals. Open `http://localhost:5173`.

The Wi-Fi check reads the machine running NestJS and depends on OS support and permissions. Speed Test measures that machine’s connection to Cloudflare. Vault encryption and decryption run in the local backend; database storage follows your Supabase configuration. Hosted Vercel builds hide the Wi-Fi pages, and Railway disables their API endpoints.

For another hosting platform, set `PSYBER_HOSTED=true` in the frontend build environment and the backend environment to apply the same limits.

Choose the setup path that matches what you want to run. A single dependency install from the repository root provides the packages used by both the frontend and backend:

```bash
npm ci
```

Use Node.js `>=22.12.0` and npm. Keep real credentials in your local `.env` file; it is ignored by Git. Start with the safe placeholders in `.env.example`:

```bash
cp .env.example .env
```

In Windows PowerShell, use `Copy-Item .env.example .env`.

## Frontend with Vite

For frontend-only work, you need Node.js and npm. No Docker, Supabase, or backend is required just to run the frontend. With dependencies installed, run:

```bash
npm run dev
```

Open `http://localhost:5173`. Without Supabase and the API configured, the landing page and frontend can be worked on, while sign-in and backend-powered features will be unavailable.

## Frontend with Docker

Docker can build and run just the frontend image without starting the backend or Supabase. From the repository root:

```bash
docker build --target frontend -t psybersec-frontend .
docker run --rm -p 4173:4173 psybersec-frontend
```

Open `http://localhost:4173`. To connect the frontend to a local Supabase instance, provide its public/publishable key at build time with `--build-arg VITE_SUPABASE_PUBLISHABLE_KEY=...`. Never put a Supabase secret/service-role key or other private credential in a `VITE_*` variable; frontend build variables are included in browser assets.

## Backend with NestJS

The backend requires Docker and the Supabase CLI to run local Supabase and PostgreSQL. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) if needed. Copy `.env.example` to `.env`, then start local Supabase from the repository root:

```bash
npx supabase start
npx supabase status -o env
```

Use the local Supabase URL, publishable key, secret key, and database URL reported by the status command to fill the matching values in `.env`. Keep the Supabase secret key server-side. The API also initializes Stripe, so set `STRIPE_SECRET_KEY` to a Stripe test-mode secret key; add the test webhook secret and price ID when using billing. Then start the backend:

```bash
npm run backend:dev
```

The API listens on `http://localhost:3000`. The local Supabase stack uses the ports shown by the CLI (typically API `54321` and database `54322`).

## Full app with Docker Compose

Docker Compose runs the API and frontend together. Start local Supabase first using the backend instructions above, then make sure `.env` contains the local Supabase values, a Stripe test secret, and `VITE_SUPABASE_PUBLISHABLE_KEY`. Build and start the app:

```bash
docker compose up --build
```

Open `http://localhost:4173`. Compose expects the local Supabase services on the host and uses host networking for the API. Stop the app with `Ctrl+C`; to remove the stopped containers, run `docker compose down`.

## Useful build commands

```bash
npm run build:frontend
npm run build:backend
npm run build
```
