import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client factory — optional persistence backend for saved reports
 * and watchlists (schema: supabase/schema.sql). Returns null when env is
 * absent; callers fall back to localStorage via the zustand store.
 */
let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key) : null;
  return client;
}

export const isSupabaseEnabled = () => getSupabase() !== null;
