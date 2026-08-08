"use server";

import { revalidatePath } from "next/cache";

import { askCoach, type CoachTurn } from "@/lib/ai/coach";
import { loadProfileScore } from "@/lib/queries/profile-score";
import { createClient } from "@/lib/supabase/server";

export type CoachResult =
  | { error: string }
  | {
      ok: true;
      reply: string;
      source: "model" | "rules";
      /** Returned so the client keeps writing to one thread, not a new one per turn. */
      conversationId: string;
    };

/**
 * One turn of the coach conversation.
 *
 * The transcript is persisted so it survives a reload, and the player's own
 * record is loaded fresh each turn — advice about a profile should reflect the
 * profile as it is right now, not as it was when the thread started.
 */
export async function sendCoachMessageAction(
  conversationId: string | null,
  message: string,
): Promise<CoachResult> {
  const trimmed = message.trim();
  if (!trimmed) return { error: "Ask something first." };
  if (trimmed.length > 2000) return { error: "That message is too long." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has expired." };

  let threadId = conversationId;
  if (!threadId) {
    const { data, error } = await supabase
      .from("ai_conversations")
      .insert({ profile_id: user.id, title: trimmed.slice(0, 60) })
      .select("id")
      .single();
    if (error) return { error: error.message };
    threadId = data.id;
  }

  const { error: userMessageError } = await supabase
    .from("ai_messages")
    .insert({ conversation_id: threadId, role: "user", content: trimmed });
  if (userMessageError) return { error: userMessageError.message };

  const [{ data: history }, context] = await Promise.all([
    supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", threadId)
      .order("created_at")
      .limit(24),
    loadCoachContext(supabase, user.id),
  ]);

  if (!context) {
    return {
      error:
        "Finish setting up your player profile — the coach works from your record.",
    };
  }

  const reply = await askCoach((history ?? []) as CoachTurn[], context);

  const { error: replyError } = await supabase
    .from("ai_messages")
    .insert({ conversation_id: threadId, role: "assistant", content: reply.text });
  if (replyError) return { error: replyError.message };

  revalidatePath("/coach");
  return {
    ok: true,
    reply: reply.text,
    source: reply.source,
    conversationId: threadId,
  };
}

async function loadCoachContext(
  supabase: Awaited<ReturnType<typeof createClient>>,
  playerId: string,
) {
  const [{ data: profile }, { data: player }, score] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, date_of_birth, city")
      .eq("id", playerId)
      .maybeSingle(),
    supabase
      .from("player_profiles")
      .select("sport_id, primary_position_id, level, preferred_foot, summary")
      .eq("profile_id", playerId)
      .maybeSingle(),
    loadProfileScore(supabase, playerId),
  ]);

  if (!profile || !player) return null;

  const [{ data: position }, { data: rawStats }, { data: definitions }] =
    await Promise.all([
      player.primary_position_id
        ? supabase
            .from("positions")
            .select("name")
            .eq("id", player.primary_position_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("player_stats")
        .select("stat_definition_id, value, source")
        .eq("player_id", playerId),
      supabase
        .from("stat_definitions")
        .select("id, label")
        .eq("sport_id", player.sport_id),
    ]);

  const labelById = new Map(
    (definitions ?? []).map((definition) => [definition.id, definition.label]),
  );

  const age = profile.date_of_birth
    ? new Date().getUTCFullYear() -
      new Date(profile.date_of_birth).getUTCFullYear()
    : null;

  return {
    displayName: profile.display_name,
    age,
    position: position?.name ?? null,
    level: player.level,
    preferredFoot: player.preferred_foot,
    city: profile.city,
    summary: player.summary,
    stats: (rawStats ?? []).flatMap((stat) => {
      const label = labelById.get(stat.stat_definition_id);
      return label
        ? [{ label, value: Number(stat.value), source: stat.source }]
        : [];
    }),
    score,
  };
}
