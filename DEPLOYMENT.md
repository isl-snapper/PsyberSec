# Production deployment

Use Vercel for the Vite frontend, Railway for the NestJS API, and hosted Supabase for PostgreSQL and Auth. Supabase supplies the `auth.users` schema and supports pgvector, which the existing migrations require.

## Supabase

1. Create a Supabase project. In its SQL editor, run the files in `supabase/migrations` in filename order on a fresh project. These migrations create the application tables, policies, triggers, and vector extension. For an existing project, apply only migrations that have not already been applied using your migration history.
2. Copy the project URL, publishable key, server-side secret key, and PostgreSQL connection string from the project dashboard. Use a session-pooler connection string if Railway cannot reach the direct IPv6 database endpoint. Preserve the SSL settings supplied by Supabase.
3. Set the Auth site URL to the Vercel production URL and add any required redirect URLs for the domains you use.

## Railway

Create a service from this repository using the repository root. Railway reads `railway.json` and builds `Dockerfile.railway`. Generate a public domain for the service. Set these service variables in Railway:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `WEB_ORIGIN` | Exact Vercel production origin, such as `https://your-app.vercel.app` |
| `DATABASE_URL` | Supabase PostgreSQL connection string |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `SUPABASE_SECRET_KEY` | Supabase server-side secret key |
| `VAULT_MASTER_KEY_SALT` | Stable random 32-byte value encoded as base64 |
| `STRIPE_SECRET_KEY` | Optional Stripe secret key to enable billing |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the deployed Stripe webhook, when billing is enabled |
| `STRIPE_PRICE_ID_PRO` | Stripe recurring price ID, when billing is enabled |
| `GEMINI_API_KEY` | Shared Gemini key if shared AI features are enabled |

Railway supplies `PORT`. Keep the vault salt stable and securely backed up because changing it prevents decryption of stored provider keys. Stripe is optional. Configure its variables and webhooks against the deployed API when enabling billing.

## Vercel

Import the repository with the root directory set to the repository root. The included `vercel.json` configures the Vite build and single-page routing. Set these environment variables for the intended deployment environment:

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | Railway public HTTPS API origin, without a trailing slash |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |

Vite embeds `VITE_*` values at build time. Redeploy after changing them. Never put database passwords, Supabase secret keys, or Stripe secrets in frontend variables.

Deploy the API and frontend, then ensure `WEB_ORIGIN` matches the final frontend origin. Multiple allowed CORS origins can be comma-separated. Preview deployments need their own explicitly allowed origins and Supabase redirect URLs when used.
