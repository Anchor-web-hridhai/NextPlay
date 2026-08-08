import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { requireSupabaseEnv } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

/**
 * Supabase client for server components, server actions, and route handlers.
 *
 * Must be created per request — never hoisted to a module-level singleton, or
 * one user's session would leak into another's request.
 */
export async function createClient() {
  // Read cookies first: awaiting it is what tells Next this request is dynamic.
  // Throwing on missing env before that point would make the error surface as a
  // prerender failure instead of the runtime message it is meant to be.
  const cookieStore = await cookies();
  const { url, anonKey } = requireSupabaseEnv();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server components cannot set cookies. That is fine: middleware has
          // already refreshed the session for this request.
        }
      },
    },
  });
}

/** The authenticated user, or null. Always verified against the auth server. */
export async function getUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/**
 * The signed-in user's profile row, or null when signed out.
 *
 * Reads through RLS like everything else — the "read public profiles" policy
 * always matches your own row.
 */
export async function getCurrentProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return data;
}
