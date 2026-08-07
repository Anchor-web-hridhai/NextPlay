"use client";

import { useState, useTransition } from "react";
import { Heart, MessageCircle } from "lucide-react";

import { addCommentAction, toggleLikeAction } from "@/app/(app)/home/actions";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, relativeTime } from "@/lib/utils";

export type FeedComment = {
  id: string;
  body: string;
  createdAt: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string | null;
};

export function PostInteractions({
  postId,
  initialLikes,
  initiallyLiked,
  comments,
  canInteract,
}: {
  postId: string;
  initialLikes: number;
  initiallyLiked: boolean;
  comments: FeedComment[];
  canInteract: boolean;
}) {
  const [liked, setLiked] = useState(initiallyLiked);
  const [likes, setLikes] = useState(initialLikes);
  const [showComments, setShowComments] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function like() {
    // Optimistic: the count moves immediately and rolls back if the write fails.
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikes((count) => count + (wasLiked ? -1 : 1));

    startTransition(async () => {
      const result = await toggleLikeAction(postId, wasLiked);
      if ("error" in result) {
        setLiked(wasLiked);
        setLikes((count) => count + (wasLiked ? 1 : -1));
        setError(result.error);
      }
    });
  }

  function comment() {
    const body = draft;
    if (!body.trim()) return;

    startTransition(async () => {
      const result = await addCommentAction(postId, body);
      if ("error" in result) setError(result.error);
      else setDraft("");
    });
  }

  return (
    <div className="mt-5 border-t border-border pt-4">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={like}
          disabled={!canInteract || pending}
          aria-pressed={liked}
          className={cn(
            "flex items-center gap-1.5 rounded-card px-2 py-1.5 text-sm",
            "transition-colors duration-150 disabled:opacity-50",
            liked ? "text-accent" : "text-muted hover:text-foreground",
          )}
        >
          <Heart className={cn("size-4", liked && "fill-current")} aria-hidden />
          {likes}
          <span className="sr-only">likes</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((open) => !open)}
          aria-expanded={showComments}
          className="flex items-center gap-1.5 rounded-card px-2 py-1.5 text-sm text-muted transition-colors duration-150 hover:text-foreground"
        >
          <MessageCircle className="size-4" aria-hidden />
          {comments.length}
          <span className="sr-only">comments</span>
        </button>
      </div>

      {showComments && (
        <div className="mt-3 space-y-4">
          {comments.length > 0 && (
            <ul className="space-y-3">
              {comments.map((item) => (
                <li key={item.id} className="flex gap-3">
                  <Avatar
                    name={item.authorName}
                    src={item.authorAvatar}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm">
                      <span className="font-display font-semibold">
                        {item.authorName}
                      </span>{" "}
                      <span className="text-muted">
                        {relativeTime(item.createdAt)}
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm text-muted">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {canInteract && (
            <div className="flex gap-2">
              <Input
                aria-label="Add a comment"
                placeholder="Add a comment"
                value={draft}
                maxLength={1000}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") comment();
                }}
              />
              <Button
                variant="secondary"
                disabled={pending || !draft.trim()}
                onClick={comment}
              >
                Send
              </Button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
