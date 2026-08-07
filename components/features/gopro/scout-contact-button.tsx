"use client";

import { useState, useTransition } from "react";
import { MessageSquare } from "lucide-react";

import { startConversationAction } from "@/app/(app)/messages/actions";
import { Button } from "@/components/ui/button";

/**
 * Opens a thread with a scout.
 *
 * The action redirects on success, so there is nothing to handle in that case —
 * only the refusal needs somewhere to go. `can_message` is re-checked by the
 * insert policy regardless of what this button does.
 */
export function ScoutContactButton({
  scoutId,
  scoutName,
}: {
  scoutId: string;
  scoutName: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <Button
        variant="secondary"
        size="sm"
        block
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await startConversationAction(scoutId);
            if (result?.error) setError(result.error);
          })
        }
      >
        <MessageSquare aria-hidden />
        {pending ? "Opening…" : `Message ${scoutName.split(" ")[0]}`}
      </Button>

      {error && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
