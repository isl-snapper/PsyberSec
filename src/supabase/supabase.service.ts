import { Injectable } from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// This is the ONE place a Supabase client is ever constructed. Every other
// module (2-5) should inject SupabaseService rather than calling
// createClient() themselves, or we end up with multiple client instances
// disagreeing about config.
//
// Two different "identities" matter here, and mixing them up is the single
// most common Supabase+backend bug:
//
//   - `admin`     bypasses row level security entirely. Only ever use this
//                 for work the SERVER does on its own behalf (webhooks,
//                 scheduled jobs, admin endpoints) where no specific user
//                 is the actor.
//   - `forUser()` queries AS the calling user, so row level security
//                 policies still apply. Use this for almost everything a
//                 normal authenticated route does. A forgotten WHERE clause
//                 here still can't leak another user's rows, because
//                 Postgres itself is enforcing the policy, not our code.

const clientOptions = {
  auth: { persistSession: false, autoRefreshToken: false },
};

@Injectable()
export class SupabaseService {
  /** Bypasses row level security. Only for server-initiated work. */
  readonly admin: SupabaseClient<Database> = createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    clientOptions,
  );

  /** Queries as the user who sent this token; row level security applies. */
  forUser(token: string): SupabaseClient<Database> {
    return createClient<Database>(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      {
        ...clientOptions,
        accessToken: async () => token,
      },
    );
  }
}
