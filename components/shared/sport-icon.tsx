import { cn } from "@/lib/utils";

/**
 * Sport symbols, drawn rather than imported.
 *
 * Lucide has no basketball or football mark, and a generic circle would make
 * the two choices look identical at a glance — which is the one thing the
 * onboarding picker must not do. These use `currentColor` so they inherit the
 * selected state from their card instead of carrying their own palette.
 */

type Props = { className?: string };

export function FootballIcon({ className }: Props) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      className={cn("size-8", className)}
      aria-hidden
    >
      <circle cx="24" cy="24" r="19" />
      {/* Centre pentagon and the seams running off it — the shorthand everyone
          reads as "football" even at 32px. */}
      <path d="M24 14.5 31 19.6 28.3 27.9H19.7L17 19.6Z" />
      <path d="M24 5.5v9M40.5 18.4 31 19.6M35.8 39.4 28.3 27.9M12.2 39.4l7.5-11.5M7.5 18.4 17 19.6" />
    </svg>
  );
}

export function BasketballIcon({ className }: Props) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={cn("size-8", className)}
      aria-hidden
    >
      <circle cx="24" cy="24" r="19" />
      {/* The four seams: two straight, two bowed. */}
      <path d="M24 5v38M5 24h38" />
      <path d="M10.6 10.6a26 26 0 0 1 0 26.8M37.4 10.6a26 26 0 0 0 0 26.8" />
    </svg>
  );
}

/** Falls back to a plain ball for any sport added later. */
export function GenericSportIcon({ className }: Props) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={cn("size-8", className)}
      aria-hidden
    >
      <circle cx="24" cy="24" r="19" />
    </svg>
  );
}

export function SportIcon({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  if (slug === "football") return <FootballIcon className={className} />;
  if (slug === "basketball") return <BasketballIcon className={className} />;
  return <GenericSportIcon className={className} />;
}
