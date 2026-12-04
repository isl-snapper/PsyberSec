import { registerAs } from '@nestjs/config';

// Central place for every env-derived value the app reads. Modules 2-5 should
// add their own registerAs() configs in this same folder rather than reading
// process.env directly inline in their services — this is what makes it easy
// to see every required env var in one place, and what makes testing with
// overridden config possible later.

export const appConfig = registerAs('app', () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  webOrigin: process.env.WEB_ORIGIN,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
}));

export const supabaseConfig = registerAs('supabase', () => ({
  url: process.env.SUPABASE_URL,
  publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
  secretKey: process.env.SUPABASE_SECRET_KEY,
  databaseUrl: process.env.DATABASE_URL,
}));
