import type { ReactNode } from "react";
import { BadgeCheck, MapPin, ShieldAlert } from "lucide-react";

import { Avatar } from "@/components/shared/avatar";
import { Chip } from "@/components/shared/chip";
import { formatLocation } from "@/lib/utils";
import type { PublicPlayer } from "@/types/database";

/**
 * The athlete card. The one place in the product that gets the full-bleed
 * treatment — name at poster size, everything else deferring to it.
 *
 * `is_minor` comes from the view, and when it is true the header says so. That
 * is deliberate: an adult approaching this profile should know before they read
 * anything else.
 */
export function SportsIdHeader({
  player,
  primaryPosition,
  secondaryPosition,
  actions,
}: {
  player: PublicPlayer;
  primaryPosition?: string;
  secondaryPosition?: string;
  actions?: ReactNode;
}) {
  const location = formatLocation(player.city, player.region);

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="flex flex-wrap items-center gap-2">
          {player.level && <Chip tone="accent">{player.level}</Chip>}
          {primaryPosition && <Chip>{primaryPosition}</Chip>}
          {secondaryPosition && <Chip>{secondaryPosition}</Chip>}
          {player.is_minor && (
            <Chip>
              <ShieldAlert className="size-3" aria-hidden />
              Under 18
            </Chip>
          )}
        </div>

        <h1 className="display-hero mt-7 text-[13vw] sm:text-6xl lg:text-8xl">
          {player.display_name}
        </h1>

        <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={player.display_name} src={player.avatar_url} size="lg" />
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 font-display font-semibold">
                @{player.handle}
                {player.is_verified && (
                  <BadgeCheck
                    className="size-4 text-accent"
                    aria-label="Identity verified"
                  />
                )}
              </p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                {player.age !== null && <span>{player.age} years old</span>}
                {location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" aria-hidden />
                    {location}
                  </span>
                )}
                {player.preferred_foot && (
                  <span>{player.preferred_foot} footed</span>
                )}
                {player.height_cm && <span>{player.height_cm} cm</span>}
              </p>
            </div>
          </div>

          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>

        {player.summary && (
          <p className="mt-8 max-w-2xl leading-relaxed text-muted">
            {player.summary}
          </p>
        )}

        {player.idol && (
          <p className="mt-6 text-sm text-muted">
            <span className="label-caps text-[11px] text-subtle">Looks up to</span>{" "}
            <span className="ml-1 text-foreground">{player.idol}</span>
          </p>
        )}
      </div>
    </header>
  );
}
