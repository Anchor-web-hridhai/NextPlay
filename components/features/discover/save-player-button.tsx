"use client";

import { useState, useTransition } from "react";
import { Bookmark, Check } from "lucide-react";

import { saveToShortlistAction } from "@/app/(app)/scouting/actions";
import { Button } from "@/components/ui/button";

export function SavePlayerButton({
  playerId,
  playerName,
  initiallySaved,
}: {
  playerId: string;
  playerName: string;
  initiallySaved: boolean;
}) {
  const [saved, setSaved] = useState(initiallySaved);
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="icon"
      disabled={pending || saved}
      aria-label={saved ? `${playerName} saved` : `Save ${playerName}`}
      onClick={() =>
        startTransition(async () => {
          const result = await saveToShortlistAction(playerId);
          if (!("error" in result)) setSaved(true);
        })
      }
    >
      {saved ? (
        <Check className="text-accent" aria-hidden />
      ) : (
        <Bookmark aria-hidden />
      )}
    </Button>
  );
}
