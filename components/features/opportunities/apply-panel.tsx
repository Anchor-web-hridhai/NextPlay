"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";

import {
  applyToOpportunityAction,
  toggleSaveOpportunityAction,
  withdrawApplicationAction,
} from "@/app/(app)/opportunities/actions";
import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { FieldShell } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import type { ApplicationStatus } from "@/types/domain";

export function ApplyPanel({
  opportunityId,
  existingApplication,
  initiallySaved,
  deadlinePassed,
}: {
  opportunityId: string;
  existingApplication: { id: string; status: ApplicationStatus } | null;
  initiallySaved: boolean;
  deadlinePassed: boolean;
}) {
  const [note, setNote] = useState("");
  const [applied, setApplied] = useState(Boolean(existingApplication));
  const [status, setStatus] = useState<ApplicationStatus | null>(
    existingApplication?.status ?? null,
  );
  const [saved, setSaved] = useState(initiallySaved);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    const wasSaved = saved;
    setSaved(!wasSaved);
    startTransition(async () => {
      const result = await toggleSaveOpportunityAction(opportunityId, wasSaved);
      if ("error" in result) {
        setSaved(wasSaved);
        setError(result.error);
      }
    });
  }

  if (applied && status !== "withdrawn") {
    return (
      <div className="space-y-3">
        <Callout tone="success" title="Application submitted">
          Status: <strong className="text-foreground">{status}</strong>. The
          organizer will update this as they review.
        </Callout>
        {existingApplication && (
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await withdrawApplicationAction(
                  existingApplication.id,
                );
                if ("error" in result) setError(result.error);
                else {
                  setStatus("withdrawn");
                  setApplied(false);
                }
              })
            }
          >
            Withdraw application
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {deadlinePassed && (
        <Callout tone="warning">
          The registration deadline has passed. You can still apply, but the
          organizer may not consider late entries.
        </Callout>
      )}

      <FieldShell
        htmlFor="applicationNote"
        label="Message to the organizer"
        hint="Optional. Your Sports ID is attached automatically."
      >
        <Textarea
          id="applicationNote"
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </FieldShell>

      {error && (
        <Callout tone="error" role="alert">
          {error}
        </Callout>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await applyToOpportunityAction(opportunityId, note);
              if ("error" in result) setError(result.error);
              else {
                setApplied(true);
                setStatus("submitted");
              }
            })
          }
        >
          {status === "withdrawn" ? "Apply again" : "Apply"}
        </Button>

        <Button variant="secondary" disabled={pending} onClick={save}>
          {saved && <Check aria-hidden />}
          {saved ? "Saved" : "Save for later"}
        </Button>
      </div>
    </div>
  );
}
