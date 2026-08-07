import type { Metadata } from "next";
import Link from "next/link";

import { CreateShortlist } from "@/components/features/scouting/create-shortlist";
import {
  ShortlistEntry,
  type ShortlistEntryData,
} from "@/components/features/scouting/shortlist-entry";
import { Callout } from "@/components/shared/callout";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Shortlists" };

export default async function ScoutingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: lists }, { data: verification }] =
    await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase
        .from("shortlists")
        .select("id, name, created_at")
        .eq("owner_id", user.id)
        .order("created_at"),
      supabase
        .from("verifications")
        .select("type, status")
        .eq("subject_profile_id", user.id)
        .in("type", ["scout", "organization"])
        .eq("status", "approved")
        .maybeSingle(),
    ]);

  if (profile?.role === "player") {
    return (
      <EmptyState
        title="Shortlists are for scouts and clubs"
        description="Your own profile is what scouts save. Keep it current and post highlights."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/home">Back to home</Link>
          </Button>
        }
      />
    );
  }

  const shortlists = lists ?? [];
  const listIds = shortlists.map((list) => list.id);

  const { data: entries } = listIds.length
    ? await supabase
        .from("shortlist_players")
        .select("shortlist_id, player_id, status, notes, added_at")
        .in("shortlist_id", listIds)
        .order("added_at", { ascending: false })
    : { data: [] };

  const playerIds = Array.from(
    new Set((entries ?? []).map((entry) => entry.player_id)),
  );

  const [{ data: players }, { data: positions }] = await Promise.all([
    playerIds.length
      ? supabase.from("public_players").select("*").in("id", playerIds)
      : Promise.resolve({ data: [] as never[] }),
    supabase.from("positions").select("id, name"),
  ]);

  const playerById = new Map((players ?? []).map((player) => [player.id, player]));
  const positionById = new Map(
    (positions ?? []).map((position) => [position.id, position.name]),
  );

  const entriesByList = new Map<string, ShortlistEntryData[]>();
  for (const entry of entries ?? []) {
    const player = playerById.get(entry.player_id);
    if (!player) continue;

    const list = entriesByList.get(entry.shortlist_id) ?? [];
    list.push({
      shortlistId: entry.shortlist_id,
      playerId: entry.player_id,
      handle: player.handle,
      displayName: player.display_name,
      avatarUrl: player.avatar_url,
      position: player.primary_position_id
        ? (positionById.get(player.primary_position_id) ?? null)
        : null,
      level: player.level,
      city: player.city,
      age: player.age,
      isVerified: player.is_verified,
      isMinor: player.is_minor,
      status: entry.status,
      notes: entry.notes,
    });
    entriesByList.set(entry.shortlist_id, list);
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        align="left"
        eyebrow="Scouting"
        title="Shortlists"
        description="Lists, statuses and notes are private to you — nothing here is visible to the player."
        action={<CreateShortlist />}
      />

      {!verification && (
        <Callout tone="warning" title="Contact with under-18 players is locked">
          You can browse, save and take notes now. Opening a conversation with a
          minor needs an approved scout or organization verification — request
          one from settings and a reviewer will check your affiliation.
        </Callout>
      )}

      {shortlists.length === 0 ? (
        <EmptyState
          title="No lists yet"
          description="Create a list, then save players to it from Discover or their profile."
          action={
            <Button asChild variant="secondary" size="sm">
              <Link href="/discover">Find players</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {shortlists.map((list) => {
            const listEntries = entriesByList.get(list.id) ?? [];
            return (
              <section key={list.id}>
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="section-title text-xl">{list.name}</h2>
                  <span className="stat-figure text-sm text-muted">
                    {listEntries.length}
                  </span>
                </div>

                {listEntries.length === 0 ? (
                  <EmptyState
                    className="mt-3"
                    title="Nothing saved to this list"
                    description="Use the bookmark on a player card to add them."
                  />
                ) : (
                  <ul className="mt-3 divide-y divide-border overflow-hidden rounded-card border border-border">
                    {listEntries.map((entry) => (
                      <ShortlistEntry
                        key={`${entry.shortlistId}-${entry.playerId}`}
                        entry={entry}
                      />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
