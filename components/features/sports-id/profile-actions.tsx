"use client";

import { useState, useTransition } from "react";
import { Bookmark, Check, MessageSquare } from "lucide-react";

import { startConversationAction } from "@/app/(app)/messages/actions";
import { saveToShortlistAction } from "@/app/(app)/scouting/actions";
import { Button } from "@/components/ui/button";

/**
 * Save and message, for a scout or organization viewing a player.
 *
 * The message button is rendered even when contact is not allowed, and says why
 * on press rather than sitting disabled with no explanation — "you need an
 * approved verification" is information the scout needs, and hiding the control
 * just makes the rule invisible.
 */
export function ProfileActions({
  playerId,
  initiallySaved,
}: {
  playerId: string;
  initiallySaved: boolean;
}) {
  const [saved, setSaved] = useState(initiallySaved);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={pending || saved}
          onClick={() =>
            startTransition(async () => {
              const result = await saveToShortlistAction(playerId);
              if ("error" in result) setError(result.error);
              else setSaved(true);
            })
          }
        >
          {saved ? <Check aria-hidden /> : <Bookmark aria-hidden />}
          {saved ? "Saved" : "Save to shortlist"}
        </Button>

        <Button
          variant="primary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await startConversationAction(playerId);
              if (result?.error) setError(result.error);
            })
          }
        >
          <MessageSquare aria-hidden />
          Message
        </Button>
      </div>

      {error && (
        <p role="alert" className="max-w-sm text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
