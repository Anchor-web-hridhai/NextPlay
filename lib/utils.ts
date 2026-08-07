import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Two-letter fallback for avatars. */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

/**
 * Age from a date of birth. Server-only by contract: `date_of_birth` is never
 * selected by a public policy, so this runs against data the client never sees.
 */
export function ageFromDateOfBirth(dob: string | Date): number {
  const birth = typeof dob === "string" ? new Date(dob) : dob;
  const now = new Date();
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - birth.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return age;
}

export function isMinor(dob: string | Date | null | undefined): boolean {
  if (!dob) return false;
  return ageFromDateOfBirth(dob) < 18;
}

/** Renders a stat according to its definition's format. */
export function formatStatValue(value: number, format: string): string {
  switch (format) {
    case "percentage":
      return `${Math.round(value)}%`;
    case "decimal":
      return value.toFixed(2);
    case "duration":
      return `${Math.round(value)}′`;
    default:
      return new Intl.NumberFormat("en-IN").format(value);
  }
}

/** "3 days ago" — relative time for feeds and threads. */
export function relativeTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];

  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return formatter.format(Math.round(seconds / size), unit);
    }
  }
  return "just now";
}

/**
 * Season label like "2025-26".
 *
 * The football year turns over in June, so anything from June onwards belongs
 * to the season named for that year.
 */
export function currentSeason(now: Date = new Date()): string {
  const year = now.getUTCMonth() >= 5 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return `${year}-${String((year + 1) % 100).padStart(2, "0")}`;
}

/** "Hyderabad, Telangana" — skips missing parts rather than leaving commas. */
export function formatLocation(
  ...parts: Array<string | null | undefined>
): string {
  return parts.filter(Boolean).join(", ");
}
