"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";

import { createShortlistAction } from "@/app/(app)/scouting/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CreateShortlist() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        New list
      </Button>
    );
  }

  function submit() {
    startTransition(async () => {
      const result = await createShortlistAction(name);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setName("");
      setOpen(false);
      setError(null);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          autoFocus
          aria-label="List name"
          placeholder="U16 Hyderabad prospects"
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
            if (event.key === "Escape") setOpen(false);
          }}
        />
        <Button variant="primary" disabled={pending || !name.trim()} onClick={submit}>
          Create
        </Button>
      </div>
      {error && <p className="text-[13px] text-destructive">{error}</p>}
    </div>
  );
}
