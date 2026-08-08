"use client";

import { createBrowserClient } from "@supabase/ssr";

import { requireSupabaseEnv } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

/**
 * Browser client for the few places that need live data — realtime message
 * threads and optimistic interactions. Everything else reads on the server.
 *
 * `createBrowserClient` memoizes internally, so calling this per component is
 * safe and does not open duplicate connections.
 */
export function createClient() {
  const { url, anonKey } = requireSupabaseEnv();
  return createBrowserClient<Database>(url, anonKey);
}
