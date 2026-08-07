import "server-only";

import type { FeedPost } from "@/components/features/feed/post-card";
import type { FeedComment } from "@/components/features/feed/post-interactions";
import type { MediaItem } from "@/components/shared/media-tile";
import { mediaUrl } from "@/lib/storage";
import type { createClient } from "@/lib/supabase/server";
import type { PostType } from "@/types/domain";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const POST_TYPE_LABEL: Record<PostType, string> = {
  highlight: "Highlight",
  match_result: "Match",
  training: "Training",
  achievement: "Achievement",
  image: "Photo",
};

export type FeedResult = {
  posts: FeedPost[];
  /** True when the viewer follows nobody and we fell back to recent activity. */
  isDiscoveryFallback: boolean;
};

/**
 * Builds the feed.
 *
 * Related rows are gathered by id in parallel rather than through embedded
 * selects — the hand-written schema types do not describe relationships, and
 * a handful of `.in()` queries is both fully typed and easy to reason about.
 */
export async function loadFeed(
  supabase: Supabase,
  viewerId: string,
  limit = 20,
): Promise<FeedResult> {
  const { data: following } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", viewerId);

  const followeeIds = (following ?? []).map((row) => row.followee_id);

  // A brand new account follows nobody. Showing an empty page would be
  // accurate and useless, so fall back to recent activity and say so.
  const isDiscoveryFallback = followeeIds.length === 0;
  const authorFilter = [viewerId, ...followeeIds];

  const query = supabase
    .from("posts")
    .select(
      "id, author_id, type, caption, event_name, opponent, match_type, position_played, played_on, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  const { data: posts } = isDiscoveryFallback
    ? await query
    : await query.in("author_id", authorFilter);

  if (!posts || posts.length === 0) {
    return { posts: [], isDiscoveryFallback };
  }

  const postIds = posts.map((post) => post.id);
  const authorIds = Array.from(new Set(posts.map((post) => post.author_id)));

  const [
    { data: authors },
    { data: verifications },
    { data: media },
    { data: likes },
    { data: comments },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, handle, display_name, avatar_url, city, region")
      .in("id", authorIds),
    supabase
      .from("verifications")
      .select("subject_profile_id")
      .in("subject_profile_id", authorIds)
      .eq("type", "identity")
      .eq("status", "approved"),
    supabase
      .from("post_media")
      .select(
        "id, post_id, media_type, storage_path, thumbnail_path, duration_seconds, sort_order",
      )
      .in("post_id", postIds)
      .order("sort_order"),
    supabase.from("post_likes").select("post_id, profile_id").in("post_id", postIds),
    supabase
      .from("comments")
      .select("id, post_id, author_id, body, created_at")
      .in("post_id", postIds)
      .order("created_at")
      .limit(200),
  ]);

  const commenterIds = Array.from(
    new Set((comments ?? []).map((comment) => comment.author_id)),
  ).filter((id) => !authorIds.includes(id));

  const { data: commenters } = commenterIds.length
    ? await supabase
        .from("profiles")
        .select("id, handle, display_name, avatar_url, city, region")
        .in("id", commenterIds)
    : { data: [] };

  const profileById = new Map(
    [...(authors ?? []), ...(commenters ?? [])].map((profile) => [
      profile.id,
      profile,
    ]),
  );
  const verifiedIds = new Set(
    (verifications ?? []).map((row) => row.subject_profile_id),
  );

  const mediaByPost = new Map<string, MediaItem[]>();
  for (const item of media ?? []) {
    const url = mediaUrl(item.storage_path);
    if (!url) continue;
    const post = posts.find((candidate) => candidate.id === item.post_id);
    const list = mediaByPost.get(item.post_id) ?? [];
    list.push({
      id: item.id,
      mediaType: item.media_type,
      url,
      thumbnailUrl: mediaUrl(item.thumbnail_path),
      label: post ? POST_TYPE_LABEL[post.type] : undefined,
      durationSeconds: item.duration_seconds,
    });
    mediaByPost.set(item.post_id, list);
  }

  const likeCount = new Map<string, number>();
  const likedByViewer = new Set<string>();
  for (const like of likes ?? []) {
    likeCount.set(like.post_id, (likeCount.get(like.post_id) ?? 0) + 1);
    if (like.profile_id === viewerId) likedByViewer.add(like.post_id);
  }

  const commentsByPost = new Map<string, FeedComment[]>();
  for (const comment of comments ?? []) {
    const author = profileById.get(comment.author_id);
    const list = commentsByPost.get(comment.post_id) ?? [];
    list.push({
      id: comment.id,
      body: comment.body,
      createdAt: comment.created_at,
      authorName: author?.display_name ?? "Unknown",
      authorHandle: author?.handle ?? "",
      authorAvatar: author?.avatar_url ?? null,
    });
    commentsByPost.set(comment.post_id, list);
  }

  const feedPosts: FeedPost[] = posts.flatMap((post) => {
    const author = profileById.get(post.author_id);
    if (!author) return [];

    return [
      {
        id: post.id,
        type: post.type,
        caption: post.caption,
        eventName: post.event_name,
        opponent: post.opponent,
        matchType: post.match_type,
        positionPlayed: post.position_played,
        playedOn: post.played_on,
        createdAt: post.created_at,
        author: {
          id: author.id,
          handle: author.handle,
          displayName: author.display_name,
          avatarUrl: author.avatar_url,
          city: author.city,
          region: author.region,
          isVerified: verifiedIds.has(author.id),
        },
        media: mediaByPost.get(post.id) ?? [],
        likes: likeCount.get(post.id) ?? 0,
        likedByViewer: likedByViewer.has(post.id),
        comments: commentsByPost.get(post.id) ?? [],
      },
    ];
  });

  return { posts: feedPosts, isDiscoveryFallback };
}
