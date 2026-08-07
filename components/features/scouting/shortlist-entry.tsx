"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BadgeCheck, Trash2 } from "lucide-react";

import {
  removeFromShortlistAction,
  updateShortlistEntryAction,
} from "@/app/(app)/scouting/actions";
import { Avatar } from "@/components/shared/avatar";
import { Chip } from "@/components/shared/chip";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SHORTLIST_STATUSES, type ShortlistStatus } from "@/types/domain";

export type ShortlistEntryData = {
  shortlistId: string;
  playerId: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  position: string | null;
  level: string | null;
  city: string | null;
  age: number | null;
  isVerified: boolean;
  isMinor: boolean;
  status: ShortlistStatus;
  notes: string | null;
};

const STATUS_LABEL: Record<ShortlistStatus, string> = {
  watching: "Watching",
  interested: "Interested",
  contacted: "Contacted",
  trial: "Trial",
  archived: "Archived",
};

/**
 * Notes are private to the list owner. The RLS policy scopes every read and
 * write through the owning shortlist, so a player can never see what was
 * written about them — that is what makes honest notes possible.
 */
export function ShortlistEntry({ entry }: { entry: ShortlistEntryData }) {
  const [status, setStatus] = useState<ShortlistStatus>(entry.status);
  const [notes, setNotes] = useState(entry.notes ?? "");
  const [saved, setSaved] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [pending, startTransition] = useTransition();

  if (removed) return null;

  function persist(patch: { status?: ShortlistStatus; notes?: string }) {
    setSaved(false);
    startTransition(async () => {
      const result = await updateShortlistEntryAction(
        entry.shortlistId,
        entry.playerId,
        patch,
      );
      if (!("error" in result)) setSaved(true);
    });
  }

  return (
    <li className="bg-surface p-5">
      <div className="flex items-start gap-3">
        <Link href={`/p/${entry.handle}`} className="shrink-0">
          <Avatar name={entry.displayName} src={entry.avatarUrl} />
        </Link>

        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <p className="flex items-center gap-1.5 font-display font-semibold">
            <Link href={`/p/${entry.handle}`} className="truncate hover:underline">
              {entry.displayName}
            </Link>
            {entry.isVerified && (
              <BadgeCheck className="size-4 shrink-0 text-accent" aria-label="Verified" />
            )}
          </p>
          <p className="mt-0.5 text-[13px] text-muted">
            {[
              entry.position,
              entry.level,
              entry.age !== null ? `${entry.age}` : null,
              entry.city,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {entry.isMinor && (
            <Chip className="mt-2">Under 18 — contact requires verification</Chip>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remove ${entry.displayName} from this list`}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await removeFromShortlistAction(
                entry.shortlistId,
                entry.playerId,
              );
              if (!("error" in result)) setRemoved(true);
            })
          }
        >
          <Trash2 aria-hidden />
        </Button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)]">
        <Select
          aria-label={`Status for ${entry.displayName}`}
          value={status}
          onChange={(event) => {
            const next = event.target.value as ShortlistStatus;
            setStatus(next);
            persist({ status: next });
          }}
        >
          {SHORTLIST_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABEL[value]}
            </option>
          ))}
        </Select>

        <Textarea
          aria-label={`Private notes on ${entry.displayName}`}
          placeholder="Private notes — only you can read these."
          className="min-h-20"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          onBlur={() => persist({ notes })}
        />
      </div>

      {saved && (
        <p className="mt-2 text-[13px] text-muted" role="status">
          Saved
        </p>
      )}
    </li>
  );
}
