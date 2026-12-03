import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";

// Supabase client for Client Components (auth only — app data goes through the Express API).
export function createClient() {
  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
