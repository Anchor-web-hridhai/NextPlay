"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { POST_TYPES } from "@/types/domain";

export type PostResult = { error: string } | { ok: true };

const postSchema = z.object({
  type: z.enum(POST_TYPES),
  caption: z.string().trim().max(600).optional().default(""),
  eventName: z.string().trim().max(120).optional().default(""),
  opponent: z.string().trim().max(120).optional().default(""),
  matchType: z.string().trim().max(60).optional().default(""),
  positionPlayed: z.string().trim().max(60).optional().default(""),
  playedOn: z.string().optional().default(""),
  media: z
    .array(
      z.object({
        mediaType: z.enum(["video", "image"]),
        storagePath: z.string().min(1).max(400),
        thumbnailPath: z.string().max(400).optional().nullable(),
        durationSeconds: z.number().int().min(0).max(36000).optional().nullable(),
      }),
    )
    .max(8)
    .default([]),
});

export async function createPostAction(input: unknown): Promise<PostResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has expired." };

  const parsed = postSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the post." };
  }
  const data = parsed.data;

  if (!data.caption && data.media.length === 0) {
    return { error: "Add a caption or some media." };
  }

  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      author_id: user.id,
      type: data.type,
      caption: data.caption || null,
      event_name: data.eventName || null,
      opponent: data.opponent || null,
      match_type: data.matchType || null,
      position_played: data.positionPlayed || null,
      played_on: data.playedOn || null,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  if (data.media.length > 0) {
    const { error: mediaError } = await supabase.from("post_media").insert(
      data.media.map((item, index) => ({
        post_id: post.id,
        media_type: item.mediaType,
        storage_path: item.storagePath,
        thumbnail_path: item.thumbnailPath ?? null,
        duration_seconds: item.durationSeconds ?? null,
        sort_order: index,
      })),
    );
    if (mediaError) return { error: mediaError.message };
  }

  revalidatePath("/home");
  return { ok: true };
}

export async function toggleLikeAction(
  postId: string,
  liked: boolean,
): Promise<PostResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };

  const { error } = liked
    ? await supabase
        .from("post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("profile_id", user.id)
    : await supabase
        .from("post_likes")
        .upsert(
          { post_id: postId, profile_id: user.id },
          { onConflict: "post_id,profile_id", ignoreDuplicates: true },
        );

  if (error) return { error: error.message };

  revalidatePath("/home");
  return { ok: true };
}

export async function addCommentAction(
  postId: string,
  body: string,
): Promise<PostResult> {
  const trimmed = body.trim();
  if (!trimmed) return { error: "Write something first." };
  if (trimmed.length > 1000) return { error: "That comment is too long." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };

  const { error } = await supabase
    .from("comments")
    .insert({ post_id: postId, author_id: user.id, body: trimmed });

  // The insert policy refuses a comment on a blocked author's post, which is
  // the realistic failure here.
  if (error) return { error: "That comment could not be posted." };

  revalidatePath("/home");
  return { ok: true };
}

export async function toggleFollowAction(
  followeeId: string,
  following: boolean,
): Promise<PostResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };
  if (user.id === followeeId) return { error: "You cannot follow yourself." };

  const { error } = following
    ? await supabase
        .from("follows")
        .delete()
        .eq("follower_id", user.id)
        .eq("followee_id", followeeId)
    : await supabase.from("follows").upsert(
        { follower_id: user.id, followee_id: followeeId },
        { onConflict: "follower_id,followee_id", ignoreDuplicates: true },
      );

  if (error) return { error: error.message };

  revalidatePath("/home");
  revalidatePath("/discover");
  return { ok: true };
}
