/**
 * Environment access for the Supabase clients.
 *
 * The public env vars must be referenced statically so Next can inline them at
 * build time — hence the literal `process.env.NEXT_PUBLIC_*` reads rather than
 * a dynamic lookup.
 *
 * `isSupabaseConfigured()` exists so the app still boots without a project
 * attached: marketing pages render, and the auth screens say plainly that the
 * backend is not connected instead of throwing an opaque runtime error.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
}

export function requireSupabaseEnv(): { url: string; anonKey: string } {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and set " +
        "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return { url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY };
}
