"use client";

import { useState, useTransition } from "react";
import { Send, Sparkles } from "lucide-react";

import { sendCoachMessageAction } from "@/app/(app)/coach/actions";
import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type CoachMessage = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "What should I work on this month?",
  "How do I make my profile stand out to a scout?",
  "What should I do to prepare for a trial?",
];

export function CoachChat({
  conversationId,
  initialMessages,
  modelConfigured,
}: {
  conversationId: string | null;
  initialMessages: CoachMessage[];
  modelConfigured: boolean;
}) {
  const [threadId, setThreadId] = useState(conversationId);
  const [messages, setMessages] = useState<CoachMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [usedFallback, setUsedFallback] = useState(false);
  const [pending, startTransition] = useTransition();

  function send(text: string) {
    const message = text.trim();
    if (!message) return;

    setMessages((current) => [...current, { role: "user", content: message }]);
    setDraft("");
    setError(null);

    startTransition(async () => {
      const result = await sendCoachMessageAction(threadId, message);

      if ("error" in result) {
        setError(result.error);
        // Drop the optimistic user turn — it was never stored.
        setMessages((current) => current.slice(0, -1));
        return;
      }

      setThreadId(result.conversationId);
      setUsedFallback(result.source === "rules");
      setMessages((current) => [
        ...current,
        { role: "assistant", content: result.reply },
      ]);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {!modelConfigured && (
        <Callout title="Coaching model not connected">
          <p>
            No <code className="font-mono text-[12px]">GROQ_API_KEY</code> is
            set, so the coach answers from your profile score instead of a
            model. The guidance below is real — it is computed from your record —
            but it is a checklist, not a conversation.
          </p>
        </Callout>
      )}

      <div className="min-h-64 space-y-4">
        {messages.length === 0 ? (
          <div className="rounded-card border border-dashed border-border p-6">
            <Sparkles className="size-5 text-accent" aria-hidden />
            <p className="mt-3 font-display font-semibold">Ask about your game</p>
            <p className="mt-1.5 text-sm text-muted">
              The coach can see your position, level, stats and profile score.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={pending}
                  onClick={() => send(suggestion)}
                  className="rounded-pill border border-border px-3.5 py-2 text-left text-[13px] text-muted transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="space-y-4">
            {messages.map((message, index) => (
              <li
                key={`${index}-${message.content.slice(0, 12)}`}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-card px-4 py-3",
                    message.role === "user"
                      ? "bg-accent text-accent-foreground"
                      : "border border-border bg-surface",
                  )}
                >
                  <p className="whitespace-pre-line text-sm leading-relaxed">
                    {message.content}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}

        {pending && (
          <p className="text-sm text-muted" role="status">
            Thinking…
          </p>
        )}
      </div>

      {usedFallback && modelConfigured && (
        <p className="text-[13px] text-muted">
          The model was unreachable, so that answer came from your profile score.
        </p>
      )}

      {error && (
        <Callout tone="error" role="alert">
          {error}
        </Callout>
      )}

      <div className="flex gap-2">
        <Textarea
          aria-label="Message the coach"
          placeholder="Ask a question"
          className="min-h-12"
          rows={2}
          maxLength={2000}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send(draft);
            }
          }}
        />
        <Button
          variant="primary"
          size="icon"
          aria-label="Send"
          disabled={pending || !draft.trim()}
          onClick={() => send(draft)}
        >
          <Send aria-hidden />
        </Button>
      </div>

      <p className="text-[13px] leading-relaxed text-muted">
        General coaching guidance only. For injuries, pain, diet or anything
        medical, speak to a doctor, physiotherapist or another qualified adult.
      </p>
    </div>
  );
}
