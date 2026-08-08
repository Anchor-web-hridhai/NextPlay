import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";

import { Chip } from "@/components/shared/chip";
import { formatLocation } from "@/lib/utils";
import type { Tables } from "@/types/database";

export type OpportunityListItem = Pick<
  Tables<"opportunities">,
  | "id"
  | "slug"
  | "title"
  | "type"
  | "description"
  | "city"
  | "region"
  | "starts_on"
  | "registration_deadline"
  | "age_min"
  | "age_max"
  | "is_published"
> & { organizerName: string | null; applicationCount?: number };

function formatDate(value: string | null): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function OpportunityCard({
  opportunity,
  href,
  footer,
}: {
  opportunity: OpportunityListItem;
  href?: string;
  footer?: React.ReactNode;
}) {
  const ageBand =
    opportunity.age_min && opportunity.age_max
      ? `${opportunity.age_min}–${opportunity.age_max}`
      : opportunity.age_min
        ? `${opportunity.age_min}+`
        : opportunity.age_max
          ? `Up to ${opportunity.age_max}`
          : null;

  const deadline = formatDate(opportunity.registration_deadline);
  const starts = formatDate(opportunity.starts_on);
  const location = formatLocation(opportunity.city, opportunity.region);

  return (
    // `relative` is load-bearing, not cosmetic. The title below stretches its
    // link across the whole card with `after:absolute after:inset-0`, and an
    // absolutely positioned element resolves against its nearest *positioned*
    // ancestor. Without this class there was none, so every card's invisible
    // overlay escaped to the initial containing block and covered the entire
    // page instead of its own card — twenty-four listings meant twenty-four
    // full-page click targets stacked on top of the interface, swallowing taps
    // meant for tabs and nav and occasionally firing the wrong navigation.
    <article className="group relative flex flex-col rounded-card border border-border bg-surface p-5 transition-colors duration-150 hover:border-foreground/25">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Chip tone="accent">{opportunity.type}</Chip>
          {ageBand && <Chip>{ageBand}</Chip>}
          {!opportunity.is_published && <Chip>Draft</Chip>}
        </div>
        {href && (
          <ArrowUpRight
            className="size-5 shrink-0 text-muted transition-colors duration-150 group-hover:text-foreground"
            aria-hidden
          />
        )}
      </div>

      <h3 className="section-title mt-6 text-xl">
        {href ? (
          <Link href={href} className="after:absolute after:inset-0">
            {opportunity.title}
          </Link>
        ) : (
          opportunity.title
        )}
      </h3>

      {opportunity.organizerName && (
        <p className="mt-1 text-[13px] text-muted">
          {opportunity.organizerName}
        </p>
      )}

      {opportunity.description && (
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
          {opportunity.description}
        </p>
      )}

      <dl className="mt-5 space-y-1.5 text-[13px] text-muted">
        {location && (
          <div className="flex items-center gap-1.5">
            <MapPin className="size-3.5" aria-hidden />
            <dt className="sr-only">Location</dt>
            <dd>{location}</dd>
          </div>
        )}
        {starts && (
          <div className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden />
            <dt className="sr-only">Starts</dt>
            <dd>
              Starts {starts}
              {deadline && ` · apply by ${deadline}`}
            </dd>
          </div>
        )}
      </dl>

      {footer && <div className="relative mt-5">{footer}</div>}
    </article>
  );
}
