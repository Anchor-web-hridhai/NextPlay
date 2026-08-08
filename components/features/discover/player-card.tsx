import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";

import { SavePlayerButton } from "@/components/features/discover/save-player-button";
import { Avatar } from "@/components/shared/avatar";
import { Chip } from "@/components/shared/chip";
import { SourceTag } from "@/components/shared/source-tag";
import { formatLocation, formatStatValue } from "@/lib/utils";
import type { PublicPlayer } from "@/types/database";
import type { StatSource } from "@/types/domain";

export type CardStat = {
  label: string;
  value: number;
  format: string;
  source: StatSource;
};

export function PlayerCard({
  player,
  position,
  stats,
  canSave,
  saved,
}: {
  player: PublicPlayer;
  position?: string;
  stats: CardStat[];
  canSave: boolean;
  saved: boolean;
}) {
  const location = formatLocation(player.city, player.region);

  return (
    <article className="flex flex-col rounded-card border border-border bg-surface p-5 transition-colors duration-150 hover:border-foreground/25">
      <div className="flex items-start gap-3">
        <Link href={`/p/${player.handle}`} className="shrink-0">
          <Avatar name={player.display_name} src={player.avatar_url} />
        </Link>

        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <h3 className="flex items-center gap-1.5 font-display font-semibold leading-tight">
            <Link href={`/p/${player.handle}`} className="truncate hover:underline">
              {player.display_name}
            </Link>
            {player.is_verified && (
              <BadgeCheck
                className="size-4 shrink-0 text-accent"
                aria-label="Identity verified"
              />
            )}
          </h3>
          <p className="mt-0.5 truncate text-[13px] text-muted">
            @{player.handle}
            {player.age !== null && ` · ${player.age}`}
          </p>
        </div>

        {canSave && (
          <SavePlayerButton
            playerId={player.id}
            playerName={player.display_name}
            initiallySaved={saved}
          />
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {position && <Chip>{position}</Chip>}
        {player.level && <Chip tone="accent">{player.level}</Chip>}
        {player.preferred_foot && <Chip>{player.preferred_foot} foot</Chip>}
      </div>

      {location && (
        <p className="mt-3 flex items-center gap-1 text-[13px] text-muted">
          <MapPin className="size-3" aria-hidden />
          {location}
          {player.is_minor && " · under 18"}
        </p>
      )}

      {stats.length > 0 && (
        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="label-caps text-[9px] text-muted">{stat.label}</dt>
              <dd className="stat-figure mt-1.5 text-xl">
                {formatStatValue(stat.value, stat.format)}
              </dd>
              <SourceTag source={stat.source} className="mt-1.5" />
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}
