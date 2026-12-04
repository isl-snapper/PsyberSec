import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(url && key);

// Keep the app renderable when setup hasn't been done yet. App.tsx shows a
// configuration screen in this state; these local placeholders are never
// used for authenticated requests because sign-in is gated there.
export const supabase = createClient(
  url || 'http://127.0.0.1:54321',
  key || 'missing-supabase-publishable-key',
);
