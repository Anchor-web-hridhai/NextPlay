import { BadgeCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import { SOURCE_LABEL, type StatSource } from "@/types/domain";

/**
 * Renders the provenance of a number or claim.
 *
 * Every stat and achievement carries a `source`, and this component reads it
 * from the data — there is deliberately no way to render a figure without
 * saying where it came from, because "unlabelled" would silently read as
 * "verified" to a scout.
 */
export function SourceTag({
  source,
  className,
}: {
  source: StatSource;
  className?: string;
}) {
  const verified = source === "verified";

  return (
    <span
      className={cn(
        "label-caps inline-flex items-center gap-1 rounded-pill px-1.5 py-0.5 text-[10px] leading-none",
        verified
          ? "bg-accent text-accent-foreground"
          : "border border-border text-muted",
        className,
      )}
    >
      {verified && <BadgeCheck className="size-2.5" aria-hidden />}
      {SOURCE_LABEL[source]}
    </span>
  );
}
