import type { Metadata } from "next";

import { DiscoverFilters } from "@/components/features/discover/discover-filters";
import { PlayerCard, type CardStat } from "@/components/features/discover/player-card";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { createClient } from "@/lib/supabase/server";
import { PLAYER_LEVELS, type PlayerLevel } from "@/types/domain";

export const metadata: Metadata = { title: "Discover" };

const RESULT_LIMIT = 36;
/** The three figures a scout scans first. Everything else is on the profile. */
const HEADLINE_STAT_KEYS = ["matches", "goals", "assists", "runs", "wickets"];

type SearchParams = {
  q?: string;
  sport?: string;
  position?: string;
  level?: string;
  city?: string;
  ageMin?: string;
  ageMax?: string;
  verified?: string;
};

function parseAge(value: string | undefined): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 5 && parsed <= 60 ? parsed : null;
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filters = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: sports }, { data: positions }, { data: viewer }] =
    await Promise.all([
      supabase.from("sports").select("id, name").eq("is_active", true).order("name"),
      supabase.from("positions").select("id, sport_id, name").order("sort_order"),
      user
        ? supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  let query = supabase
    .from("public_players")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(RESULT_LIMIT);

  if (filters.q) {
    // Matches either the display name or the handle.
    const term = filters.q.replace(/[%,]/g, "");
    query = query.or(`display_name.ilike.%${term}%,handle.ilike.%${term}%`);
  }
  if (filters.sport) query = query.eq("sport_id", filters.sport);
  if (filters.position) query = query.eq("primary_position_id", filters.position);
  if (filters.level && PLAYER_LEVELS.includes(filters.level as PlayerLevel)) {
    query = query.eq("level", filters.level);
  }
  if (filters.city) query = query.ilike("city", `%${filters.city}%`);
  if (filters.verified === "1") query = query.eq("is_verified", true);

  const ageMin = parseAge(filters.ageMin);
  const ageMax = parseAge(filters.ageMax);
  if (ageMin !== null) query = query.gte("age", ageMin);
  if (ageMax !== null) query = query.lte("age", ageMax);

  const { data: players, error } = await query;
  const results = players ?? [];
  const playerIds = results.map((player) => player.id);

  const canSave = viewer?.role === "scout" || viewer?.role === "organization";

  const [{ data: statDefinitions }, { data: stats }, { data: savedRows }] =
    await Promise.all([
      supabase
        .from("stat_definitions")
        .select("id, key, label, format, sort_order")
        .in("key", HEADLINE_STAT_KEYS)
        .order("sort_order"),
      playerIds.length
        ? supabase
            .from("player_stats")
            .select("player_id, stat_definition_id, value, source")
            .in("player_id", playerIds)
        : Promise.resolve({ data: [] as never[] }),
      canSave && user && playerIds.length
        ? loadSavedPlayerIds(supabase, user.id, playerIds)
        : Promise.resolve({ data: [] as string[] }),
    ]);

  const definitionById = new Map(
    (statDefinitions ?? []).map((definition) => [definition.id, definition]),
  );
  const statsByPlayer = new Map<string, CardStat[]>();
  for (const stat of stats ?? []) {
    const definition = definitionById.get(stat.stat_definition_id);
    if (!definition) continue;
    const list = statsByPlayer.get(stat.player_id) ?? [];
    if (list.length >= 3) continue;
    list.push({
      label: definition.label,
      value: Number(stat.value),
      format: definition.format,
      source: stat.source,
    });
    statsByPlayer.set(stat.player_id, list);
  }

  const savedIds = new Set(savedRows ?? []);
  const positionById = new Map(
    (positions ?? []).map((position) => [position.id, position.name]),
  );

  return (
    <div className="space-y-8">
      <SectionHeader
        align="left"
        eyebrow="Discover"
        title="Find players"
        description="Filters run against the public projection — city and region only, never a precise location."
      />

      <DiscoverFilters
        sports={sports ?? []}
        positions={(positions ?? []).map((position) => ({
          id: position.id,
          name: position.name,
          sportId: position.sport_id,
        }))}
      />

      <div>
        <p className="label-caps text-[11px] text-muted">
          {results.length === RESULT_LIMIT
            ? `First ${RESULT_LIMIT} results`
            : `${results.length} result${results.length === 1 ? "" : "s"}`}
        </p>

        {error ? (
          <EmptyState
            className="mt-4"
            title="Search failed"
            description={error.message}
          />
        ) : results.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No players match those filters"
            description="Widen the age range, clear the position, or drop the city and try again."
          />
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((player) => (
              <PlayerCard
                key={player.id}
                player={player}
                position={
                  player.primary_position_id
                    ? positionById.get(player.primary_position_id)
                    : undefined
                }
                stats={statsByPlayer.get(player.id) ?? []}
                canSave={canSave}
                saved={savedIds.has(player.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Which of these players the viewer already has on a shortlist. */
async function loadSavedPlayerIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ownerId: string,
  playerIds: string[],
): Promise<{ data: string[] }> {
  const { data: lists } = await supabase
    .from("shortlists")
    .select("id")
    .eq("owner_id", ownerId);

  const listIds = (lists ?? []).map((list) => list.id);
  if (listIds.length === 0) return { data: [] };

  const { data } = await supabase
    .from("shortlist_players")
    .select("player_id")
    .in("shortlist_id", listIds)
    .in("player_id", playerIds);

  return { data: (data ?? []).map((row) => row.player_id) };
}
