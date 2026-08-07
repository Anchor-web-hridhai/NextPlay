import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  AUTH_ROUTES,
  DEFAULT_SIGNED_IN_ROUTE,
  PROTECTED_PREFIXES,
} from "@/lib/constants";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";

function matchesPrefix(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Refreshes the auth cookie on every request and gates the app routes.
 *
 * This is a convenience layer, not the security boundary — RLS is. Middleware
 * exists so a signed-out visitor gets a login screen instead of an empty page.
 */
export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Without a project attached, marketing and auth pages still render; the auth
  // forms explain what is missing rather than failing on a thrown env error.
  if (!isSupabaseConfigured()) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser() revalidates against the auth server. Do not swap this for
  // getSession(), which trusts a cookie the client could have forged.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && matchesPrefix(pathname, PROTECTED_PREFIXES)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user && matchesPrefix(pathname, AUTH_ROUTES)) {
    const url = request.nextUrl.clone();
    url.pathname = DEFAULT_SIGNED_IN_ROUTE;
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
