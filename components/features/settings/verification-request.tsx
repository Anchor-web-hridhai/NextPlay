"use client";

import { useState, useTransition } from "react";

import { requestVerificationAction } from "@/app/(app)/settings/actions";
import { Callout } from "@/components/shared/callout";
import { Chip } from "@/components/shared/chip";
import { Button } from "@/components/ui/button";
import { FieldShell } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { VerificationStatus, VerificationType } from "@/types/domain";

export function VerificationRequest({
  type,
  title,
  description,
  evidenceHint,
  existing,
}: {
  type: VerificationType;
  title: string;
  description: string;
  evidenceHint: string;
  existing: { status: VerificationStatus } | null;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [filed, setFiled] = useState(false);
  const [pending, startTransition] = useTransition();

  const status = filed ? "pending" : existing?.status;

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="section-title text-lg">{title}</h3>
        {status && (
          <Chip tone={status === "approved" ? "accent" : "default"}>
            {status}
          </Chip>
        )}
      </div>

      <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>

      {status === "approved" ? (
        <p className="mt-4 text-sm text-muted">
          Approved. Nothing further to do.
        </p>
      ) : status === "pending" ? (
        <p className="mt-4 text-sm text-muted">
          Under review. You will get a notification when it is decided.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <FieldShell
            htmlFor={`evidence-${type}`}
            label="Evidence link"
            hint={evidenceHint}
          >
            <Input
              id={`evidence-${type}`}
              type="url"
              inputMode="url"
              placeholder="https://"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          </FieldShell>

          {error && (
            <Callout tone="error" role="alert">
              {error}
            </Callout>
          )}

          <Button
            variant="primary"
            disabled={pending || !url.trim()}
            onClick={() =>
              startTransition(async () => {
                const result = await requestVerificationAction(type, url);
                if ("error" in result) setError(result.error);
                else setFiled(true);
              })
            }
          >
            {pending ? "Filing…" : "Request verification"}
          </Button>
        </div>
      )}
    </section>
  );
}
