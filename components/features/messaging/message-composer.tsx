"use client";

import { useState, useTransition } from "react";
import { Send } from "lucide-react";

import { sendMessageAction } from "@/app/(app)/messages/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

export function MessageComposer({
  conversationId,
}: {
  conversationId: string;
}) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    if (!body.trim()) return;
    const outgoing = body;

    startTransition(async () => {
      const result = await sendMessageAction(conversationId, outgoing);
      if (result?.error) setError(result.error);
      else {
        setBody("");
        setError(null);
      }
    });
  }

  return (
    <div className="border-t border-border bg-background pt-4">
      <div className="flex gap-2">
        <Textarea
          aria-label="Message"
          placeholder="Write a message"
          className="min-h-12"
          rows={2}
          maxLength={4000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends; Shift+Enter adds a line. Standard for chat, and the
            // hint below says so rather than leaving it to be discovered.
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
        />
        <Button
          variant="primary"
          size="icon"
          aria-label="Send message"
          disabled={pending || !body.trim()}
          onClick={send}
        >
          <Send aria-hidden />
        </Button>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-[13px] text-destructive">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-[13px] text-muted">
          Enter to send, Shift + Enter for a new line.
        </p>
      )}
    </div>
  );
}
