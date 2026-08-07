import { BadgeCheck, MapPin } from "lucide-react";

import { Chip } from "@/components/shared/chip";
import { SourceTag } from "@/components/shared/source-tag";
import type { StatSource } from "@/types/domain";

/**
 * A product shot of the Sports ID, using an invented player.
 *
 * The "Example" chip is not decoration — this card shows numbers, and a viewer
 * must never be able to mistake illustrative figures for a real athlete's
 * record.
 */

const EXAMPLE = {
  name: "Aarav Menon",
  age: 16,
  position: "Left Winger",
  city: "Hyderabad",
  region: "Telangana",
  level: "Academy",
  stats: [
    { label: "Goals", value: "14", source: "self_reported" as StatSource },
    { label: "Assists", value: "9", source: "self_reported" as StatSource },
    { label: "Minutes", value: "1,240", source: "verified" as StatSource },
  ],
};

export function SportsIdPreview() {
  return (
    <figure className="rounded-card border border-border bg-surface p-6">
      <figcaption className="mb-5">
        <Chip>Example profile</Chip>
      </figcaption>

      <div className="flex items-start gap-4">
        <div
          aria-hidden
          className="grid size-14 shrink-0 place-items-center rounded-card bg-surface-2 font-display text-lg font-bold"
        >
          AM
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-display text-xl font-bold leading-tight">
            {EXAMPLE.name}
            <BadgeCheck
              className="size-4 text-accent"
              aria-label="Identity verified"
            />
          </p>
          <p className="mt-1 text-sm text-muted">
            {EXAMPLE.age} · {EXAMPLE.position} · {EXAMPLE.level}
          </p>
          <p className="mt-1.5 flex items-center gap-1 text-[13px] text-muted">
            <MapPin className="size-3" aria-hidden />
            {EXAMPLE.city}, {EXAMPLE.region}
          </p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-border bg-border">
        {EXAMPLE.stats.map((stat) => (
          <div key={stat.label} className="bg-surface-2 px-3 py-4">
            <dt className="label-caps text-[10px] text-muted">{stat.label}</dt>
            <dd className="stat-figure mt-2 text-3xl">{stat.value}</dd>
            <SourceTag source={stat.source} className="mt-3" />
          </div>
        ))}
      </dl>
    </figure>
  );
}
