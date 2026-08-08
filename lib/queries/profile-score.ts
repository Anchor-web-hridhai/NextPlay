import "server-only";

import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type ScoreComponent = {
  key: string;
  label: string;
  earned: number;
  max: number;
  /** What to do about it — empty when the component is already full. */
  advice: string;
};

export type ProfileScore = {
  total: number;
  max: number;
  components: ScoreComponent[];
};

/**
 * Profile completeness, computed from the record itself.
 *
 * Deliberately arithmetic rather than generated: a player deserves to know
 * exactly why their score is what it is and exactly what moves it. Nothing here
 * predicts ability — it measures how much of the profile a scout can actually
 * read.
 */
export async function loadProfileScore(
  supabase: Supabase,
  playerId: string,
): Promise<ProfileScore | null> {
  const [
    { data: profile },
    { data: player },
    { data: stats },
    { data: achievements },
    { data: history },
    { data: posts },
    { data: verifications },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("avatar_url, bio, city, region")
      .eq("id", playerId)
      .maybeSingle(),
    supabase
      .from("player_profiles")
      .select("summary, level, preferred_foot, height_cm, primary_position_id")
      .eq("profile_id", playerId)
      .maybeSingle(),
    supabase.from("player_stats").select("id").eq("player_id", playerId),
    supabase.from("achievements").select("id").eq("player_id", playerId),
    supabase.from("player_team_history").select("id").eq("player_id", playerId),
    supabase.from("posts").select("id").eq("author_id", playerId),
    supabase
      .from("verifications")
      .select("type")
      .eq("subject_profile_id", playerId)
      .eq("status", "approved"),
  ]);

  if (!player) return null;

  const scaled = (count: number, target: number, max: number) =>
    Math.round(Math.min(count / target, 1) * max);

  const hasIdentity = (verifications ?? []).some(
    (record) => record.type === "identity",
  );

  const basicsEarned =
    (player.primary_position_id ? 3 : 0) +
    (player.level ? 3 : 0) +
    (player.preferred_foot ? 2 : 0) +
    (player.height_cm ? 2 : 0);

  const components: ScoreComponent[] = [
    {
      key: "identity",
      label: "Identity verified",
      earned: hasIdentity ? 15 : 0,
      max: 15,
      advice: hasIdentity
        ? ""
        : "Request identity verification from settings. Scouts filter on it.",
    },
    {
      key: "avatar",
      label: "Profile photo",
      earned: profile?.avatar_url ? 5 : 0,
      max: 5,
      advice: profile?.avatar_url ? "" : "Add a clear head-and-shoulders photo.",
    },
    {
      key: "summary",
      label: "Written summary",
      earned: player.summary && player.summary.length >= 40 ? 10 : 0,
      max: 10,
      advice:
        player.summary && player.summary.length >= 40
          ? ""
          : "Write two or three lines on how you play. Under 40 characters does not count.",
    },
    {
      key: "basics",
      label: "Position, level, physical",
      earned: basicsEarned,
      max: 10,
      advice:
        basicsEarned === 10
          ? ""
          : "Fill in position, level, preferred foot and height — these drive every search filter.",
    },
    {
      key: "location",
      label: "Location",
      earned: profile?.city && profile?.region ? 10 : 0,
      max: 10,
      advice:
        profile?.city && profile?.region
          ? ""
          : "Add your city and region so nearby clubs can find you.",
    },
    {
      key: "stats",
      label: "Season stats",
      earned: scaled((stats ?? []).length, 6, 20),
      max: 20,
      advice:
        (stats ?? []).length >= 6
          ? ""
          : `Enter ${6 - (stats ?? []).length} more figures for this season.`,
    },
    {
      key: "highlights",
      label: "Highlights posted",
      earned: scaled((posts ?? []).length, 4, 20),
      max: 20,
      advice:
        (posts ?? []).length >= 4
          ? ""
          : "Post clips. A scout will watch thirty seconds of footage before reading anything.",
    },
    {
      key: "achievements",
      label: "Achievements",
      earned: scaled((achievements ?? []).length, 3, 5),
      max: 5,
      advice:
        (achievements ?? []).length >= 3
          ? ""
          : "List tournament results, call-ups and awards.",
    },
    {
      key: "teams",
      label: "Team history",
      earned: scaled((history ?? []).length, 2, 5),
      max: 5,
      advice:
        (history ?? []).length >= 2
          ? ""
          : "Add the clubs and school sides you have played for.",
    },
  ];

  return {
    total: components.reduce((sum, component) => sum + component.earned, 0),
    max: components.reduce((sum, component) => sum + component.max, 0),
    components,
  };
}
