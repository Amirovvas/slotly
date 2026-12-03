import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

const serverAuthOptions = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
} as const;

// Used to verify user access tokens (respects RLS, no elevated privileges).
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, serverAuthOptions);

// Service-role client — BYPASSES RLS. Backend only; every call must be preceded
// by an explicit authorization check in the service layer.
export const supabaseAdmin = env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, serverAuthOptions)
  : null;
