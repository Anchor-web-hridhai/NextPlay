import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * The mark is a chevron stack — an upward step, drawn in `currentColor` so the
 * same component works on the off-white ground and on charcoal. The wordmark
 * reads from `BRAND.name`, so renaming the product never touches this file.
 */
export function Logo({
  className,
  showWordmark = true,
  accentMark = true,
}: {
  className?: string;
  showWordmark?: boolean;
  /** Tint the mark lime. Off for dense surfaces where the accent is spent elsewhere. */
  accentMark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={cn("size-6 shrink-0", accentMark && "text-accent")}
        fill="none"
      >
        <path
          d="M3 13.5 12 5l9 8.5"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="square"
        />
        <path
          d="M3 19.5 12 11l9 8.5"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="square"
          opacity="0.35"
        />
      </svg>
      {/* The mark alone is not a name, so it gets a text alternative — but only
          when the wordmark is hidden, otherwise the name is announced twice. */}
      <span
        className={
          showWordmark
            ? "font-display text-lg font-bold tracking-[-0.03em]"
            : "sr-only"
        }
      >
        {BRAND.name}
      </span>
    </span>
  );
}
