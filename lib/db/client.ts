import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// One shared client, so the sign-in session is read from a single place.
// Returns null when no database is configured, so the app runs on demo data.
let client: SupabaseClient | null | undefined;

export function getClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key) : null;
  return client;
}
