// Placeholder Supabase generated types. Replace this file's contents with the
// real output of:
//
//   npx supabase gen types typescript --local > src/supabase/database.types.ts
//
// Run that command after every migration (including the ones Modules 2-5
// will add) so that a query against a column or table that doesn't exist
// fails to compile instead of failing at runtime.

export interface Database {
  public: {
    Tables: Record<string, unknown>;
    Views: Record<string, unknown>;
    Functions: Record<string, unknown>;
  };
}
