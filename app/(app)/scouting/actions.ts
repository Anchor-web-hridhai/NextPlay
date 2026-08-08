"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { ShortlistStatus } from "@/types/domain";

export type ScoutingResult = { error: string } | { ok: true };

const DEFAULT_SHORTLIST_NAME = "Watchlist";

/** Finds or creates the caller's default shortlist. */
async function defaultShortlistId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ownerId: string,
): Promise<{ id: string } | { error: string }> {
  const { data: existing } = await supabase
    .from("shortlists")
    .select("id")
    .eq("owner_id", ownerId)
    .order("created_at")
    .limit(1);

  if (existing && existing.length > 0) return { id: existing[0].id };

  const { data, error } = await supabase
    .from("shortlists")
    .insert({ owner_id: ownerId, name: DEFAULT_SHORTLIST_NAME })
    .select("id")
    .single();

  if (error) return { error: error.message };
  return { id: data.id };
}

export async function saveToShortlistAction(
  playerId: string,
  shortlistId?: string,
): Promise<ScoutingResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to save players." };

  let listId = shortlistId;
  if (!listId) {
    const result = await defaultShortlistId(supabase, user.id);
    if ("error" in result) return result;
    listId = result.id;
  }

  const { error } = await supabase
    .from("shortlist_players")
    .upsert(
      { shortlist_id: listId, player_id: playerId },
      { onConflict: "shortlist_id,player_id", ignoreDuplicates: true },
    );

  if (error) return { error: error.message };

  revalidatePath("/scouting");
  return { ok: true };
}

export async function removeFromShortlistAction(
  shortlistId: string,
  playerId: string,
): Promise<ScoutingResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("shortlist_players")
    .delete()
    .eq("shortlist_id", shortlistId)
    .eq("player_id", playerId);

  if (error) return { error: error.message };

  revalidatePath("/scouting");
  return { ok: true };
}

/**
 * Notes and status are private to the list owner — the RLS policy on
 * `shortlist_players` scopes every read and write through the owning shortlist,
 * so a player can never see what a scout wrote about them.
 */
export async function updateShortlistEntryAction(
  shortlistId: string,
  playerId: string,
  patch: { status?: ShortlistStatus; notes?: string },
): Promise<ScoutingResult> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("shortlist_players")
    .update({
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes || null } : {}),
    })
    .eq("shortlist_id", shortlistId)
    .eq("player_id", playerId);

  if (error) return { error: error.message };

  revalidatePath("/scouting");
  return { ok: true };
}

export async function createShortlistAction(
  name: string,
): Promise<ScoutingResult> {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Give the list a name." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };

  const { error } = await supabase
    .from("shortlists")
    .insert({ owner_id: user.id, name: trimmed.slice(0, 80) });

  if (error) return { error: error.message };

  revalidatePath("/scouting");
  return { ok: true };
}
