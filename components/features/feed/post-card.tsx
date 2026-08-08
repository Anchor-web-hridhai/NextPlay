import Link from "next/link";
import { BadgeCheck } from "lucide-react";

import {
  PostInteractions,
  type FeedComment,
} from "@/components/features/feed/post-interactions";
import { Avatar } from "@/components/shared/avatar";
import { Chip } from "@/components/shared/chip";
import { MediaTile, type MediaItem } from "@/components/shared/media-tile";
import { formatLocation, relativeTime } from "@/lib/utils";
import type { PostType } from "@/types/domain";

const TYPE_LABEL: Record<PostType, string> = {
  highlight: "Highlight",
  match_result: "Match",
  training: "Training",
  achievement: "Achievement",
  image: "Photo",
};

export type FeedPost = {
  id: string;
  type: PostType;
  caption: string | null;
  eventName: string | null;
  opponent: string | null;
  matchType: string | null;
  positionPlayed: string | null;
  playedOn: string | null;
  createdAt: string;
  author: {
    id: string;
    handle: string;
    displayName: string;
    avatarUrl: string | null;
    city: string | null;
    region: string | null;
    isVerified: boolean;
  };
  media: MediaItem[];
  likes: number;
  likedByViewer: boolean;
  comments: FeedComment[];
};

export function PostCard({
  post,
  canInteract,
}: {
  post: FeedPost;
  canInteract: boolean;
}) {
  const matchLine = [
    post.eventName,
    post.opponent ? `vs ${post.opponent}` : null,
    post.positionPlayed,
    post.playedOn
      ? new Date(post.playedOn).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="rounded-card border border-border bg-surface p-5">
      <header className="flex items-start gap-3">
        <Link href={`/p/${post.author.handle}`} className="shrink-0">
          <Avatar name={post.author.displayName} src={post.author.avatarUrl} />
        </Link>

        {/*
          Display names and handles are free text with no guaranteed spaces, and
          a single unbroken string sets this flex item's min-content width. That
          is enough to push a grid column past the viewport and give the whole
          page a horizontal scrollbar on a phone.

          `overflow-wrap: anywhere` rather than `break-word` on purpose: only
          `anywhere` is taken into account when the intrinsic minimum size is
          calculated, which is the number doing the damage here.
        */}
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <p className="flex flex-wrap items-center gap-x-1.5">
            <Link
              href={`/p/${post.author.handle}`}
              className="font-display font-semibold hover:underline"
            >
              {post.author.displayName}
            </Link>
            {post.author.isVerified && (
              <BadgeCheck
                className="size-4 shrink-0 text-accent"
                aria-label="Identity verified"
              />
            )}
            <span className="text-sm text-muted">
              @{post.author.handle} · {relativeTime(post.createdAt)}
            </span>
          </p>
          {formatLocation(post.author.city, post.author.region) && (
            <p className="text-[13px] text-muted">
              {formatLocation(post.author.city, post.author.region)}
            </p>
          )}
        </div>

        <Chip className="shrink-0">{TYPE_LABEL[post.type]}</Chip>
      </header>

      {post.caption && (
        <p className="mt-4 whitespace-pre-line leading-relaxed">
          {post.caption}
        </p>
      )}

      {matchLine && (
        <p className="mt-2 text-[13px] text-muted">{matchLine}</p>
      )}

      {post.media.length > 0 && (
        <div
          className={
            post.media.length === 1
              ? "mt-4"
              : "mt-4 grid gap-3 sm:grid-cols-2"
          }
        >
          {post.media.map((item) => (
            <MediaTile key={item.id} item={item} />
          ))}
        </div>
      )}

      <PostInteractions
        postId={post.id}
        initialLikes={post.likes}
        initiallyLiked={post.likedByViewer}
        comments={post.comments}
        canInteract={canInteract}
      />
    </article>
  );
}
