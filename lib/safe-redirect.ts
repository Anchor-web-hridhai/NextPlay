import { DEFAULT_SIGNED_IN_ROUTE } from "@/lib/constants";

/**
 * Normalises a `?next=` value to an in-app path.
 *
 * Anything that could leave the origin is discarded. Protocol-relative values
 * (`//evil.example`) and the backslash variant browsers also normalise to a
 * host (`/\evil.example`) are the cases that matter — both start with a single
 * slash and would otherwise pass a naive check.
 */
export function safeNextPath(
  value: string | null | undefined,
  fallback: string = DEFAULT_SIGNED_IN_ROUTE,
): string {
  if (!value) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
