"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";

import { setApplicationStatusAction } from "@/app/(app)/opportunities/actions";
import { Avatar } from "@/components/shared/avatar";
import { Chip } from "@/components/shared/chip";
import { Select } from "@/components/ui/select";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/domain";

export type ApplicationRowData = {
  id: string;
  status: ApplicationStatus;
  note: string | null;
  createdAt: string;
  player: {
    handle: string;
    displayName: string;
    avatarUrl: string | null;
    age: number | null;
    city: string | null;
    level: string | null;
    isVerified: boolean;
    isMinor: boolean;
  } | null;
};

export function ApplicationRow({ application }: { application: ApplicationRowData }) {
  const [status, setStatus] = useState<ApplicationStatus>(application.status);
  const [pending, startTransition] = useTransition();
  const player = application.player;

  return (
    <li className="flex flex-wrap items-start gap-4 bg-surface p-5">
      {player ? (
        <>
          <Link href={`/p/${player.handle}`} className="shrink-0">
            <Avatar name={player.displayName} src={player.avatarUrl} />
          </Link>

          <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <p className="flex items-center gap-1.5 font-display font-semibold">
              <Link href={`/p/${player.handle}`} className="hover:underline">
                {player.displayName}
              </Link>
              {player.isVerified && (
                <BadgeCheck className="size-4 text-accent" aria-label="Verified" />
              )}
            </p>
            <p className="mt-0.5 text-[13px] text-muted">
              {[
                player.age !== null ? `${player.age}` : null,
                player.level,
                player.city,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {player.isMinor && <Chip className="mt-2">Under 18</Chip>}
            {application.note && (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {application.note}
              </p>
            )}
          </div>
        </>
      ) : (
        <p className="flex-1 text-sm text-muted">
          This applicant&rsquo;s profile is no longer available.
        </p>
      )}

      <Select
        aria-label="Application status"
        className="h-9 w-36 text-[13px]"
        value={status}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value as ApplicationStatus;
          setStatus(next);
          startTransition(async () => {
            await setApplicationStatusAction(application.id, next);
          });
        }}
      >
        {APPLICATION_STATUSES.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </Select>
    </li>
  );
}
