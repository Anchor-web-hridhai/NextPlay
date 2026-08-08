import "server-only";

import { headers } from "next/headers";

/**
 * Absolute origin for links that travel outside the app — confirmation and
 * password-reset emails.
 *
 * Prefers the configured value; falls back to the forwarded headers so local
 * development and preview deployments work without extra configuration.
 */
export async function getSiteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");

  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const protocol =
    headerList.get("x-forwarded-proto") ??
    (host?.startsWith("localhost") ? "http" : "https");

  return host ? `${protocol}://${host}` : "http://localhost:3000";
}
