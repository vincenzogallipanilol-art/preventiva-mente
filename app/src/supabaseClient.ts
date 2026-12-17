import { createClient } from "@supabase/supabase-js";

// Publishable (anon) key — safe to ship client-side, access is enforced by Postgres RLS.
const SUPABASE_URL = "https://zemmudhurplqrppjkkir.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_pztwAEAEGzDiLuAWkYvyPg_9yuIZQGr";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
