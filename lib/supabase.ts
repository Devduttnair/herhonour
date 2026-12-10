// Supabase client for the shared backend.
//
// Safe no-op when env vars are absent: getSupabase() returns null and
// the app keeps its browser-localStorage store (lib/api.ts). Nothing
// breaks, nothing is charged, and the build passes with no env set.
//
// Devdutt must provide (Vercel -> Environment Variables):
//   NEXT_PUBLIC_SUPABASE_URL        - Supabase project URL
//   NEXT_PUBLIC_SUPABASE_ANON_KEY   - Supabase anon public key
//   SUPABASE_SERVICE_ROLE_KEY       - service role key, Sensitive,
//                                     server routes only, never in the browser
// Tables and Row Level Security live in supabase/schema.sql. When the
// keys are set, lib/api.ts is the one file to swap from localStorage
// to Supabase calls against those tables; the UI does not change.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cached: SupabaseClient | null | undefined;

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    cached = null;
    return null;
  }
  cached = createClient(url, anonKey);
  return cached;
}

// Server-only client with the service role key. Bypasses Row Level
// Security, so use it only in server routes after checking the user's
// own session (see lib/api.ts sessions table). Returns null when the
// service key is absent.
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}
