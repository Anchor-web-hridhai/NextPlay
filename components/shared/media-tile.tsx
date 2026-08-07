"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";

import { Chip } from "@/components/shared/chip";
import { cn } from "@/lib/utils";

export type MediaItem = {
  id: string;
  mediaType: "video" | "image";
  url: string;
  thumbnailUrl: string | null;
  label?: string;
  caption?: string | null;
  durationSeconds?: number | null;
};

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
}

/**
 * A media tile in the grid.
 *
 * Video does not autoplay and carries no preload — a feed of muted clips
 * playing themselves is both hostile on a phone plan and, for highlight reels,
 * genuinely worse: the viewer wants to choose the clip.
 */
export function MediaTile({
  item,
  className,
}: {
  item: MediaItem;
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const poster = item.thumbnailUrl ?? undefined;

  return (
    <figure
      className={cn(
        "group relative overflow-hidden rounded-card border border-border bg-surface-2",
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full">
        {item.mediaType === "video" ? (
          playing ? (
            <video
              src={item.url}
              poster={poster}
              controls
              autoPlay
              playsInline
              className="size-full object-cover"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="size-full"
              aria-label={`Play ${item.caption ?? "highlight"}`}
            >
              {poster ? (
                <Image
                  src={poster}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 33vw, 50vw"
                  className="object-cover"
                />
              ) : (
                <span className="absolute inset-0 bg-surface-2" />
              )}
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid size-12 place-items-center rounded-full bg-accent text-accent-foreground transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105">
                  <Play className="size-5 translate-x-px" aria-hidden />
                </span>
              </span>
            </button>
          )
        ) : (
          <Image
            src={item.url}
            alt={item.caption ?? ""}
            fill
            sizes="(min-width: 1024px) 33vw, 50vw"
            className="object-cover"
          />
        )}
      </div>

      {item.label && (
        <figcaption className="pointer-events-none absolute right-3 top-3">
          <Chip tone="overlay">{item.label}</Chip>
        </figcaption>
      )}

      {item.mediaType === "video" && !playing && item.durationSeconds ? (
        <span className="pointer-events-none absolute bottom-3 left-3">
          <Chip tone="overlay">{formatDuration(item.durationSeconds)}</Chip>
        </span>
      ) : null}
    </figure>
  );
}
