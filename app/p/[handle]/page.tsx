import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AchievementList } from "@/components/features/sports-id/achievement-list";
import {
  OrgProfile,
  type OrgProfileView,
} from "@/components/features/sports-id/org-profile";
import type { OpportunityListItem } from "@/components/features/opportunities/opportunity-card";
import { ProfileActions } from "@/components/features/sports-id/profile-actions";
import { SportsIdHeader } from "@/components/features/sports-id/sports-id-header";
import { StatGrid, type DisplayStat } from "@/components/features/sports-id/stat-grid";
import { TeamHistory, type TeamSpell } from "@/components/features/sports-id/team-history";
import { EmptyState } from "@/components/shared/empty-state";
import { Logo } from "@/components/shared/logo";
import { MediaTile, type MediaItem } from "@/components/shared/media-tile";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mediaUrl } from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { POST_TYPES } from "@/types/domain";

export const dynamic = "force-dynamic";

/**
 * The bar shown above a public profile. Shared by the player and club views so
 * the two pages are obviously the same product.
 */
function PublicHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="border-b border-border">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-5">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {signedIn ? (
            <Button asChild variant="secondary" size="sm">
              <Link href="/home">Open app</Link>
            </Button>
          ) : (
            <Button asChild variant="primary" size="sm">
              <Link href="/signup">Get started</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Loads a club, academy or scout by handle.
 *
 * Columns are listed explicitly rather than selected with `*`: the `profiles`
 * policy permits reading the whole row, and that row carries `date_of_birth`,
 * `lat` and `lng`. Naming the safe columns keeps this page from becoming the
 * one public route that leaks them.
 */
async function loadOrgProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  handle: string,
  viewerId: string | null,
): Promise<{
  profile: OrgProfileView;
  listings: OpportunityListItem[];
} | null> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, handle, display_name, avatar_url, bio, city, region, role, is_public")
    .eq("handle", handle)
    .maybeSingle();

  if (!profile) return null;
  // You can always open your own page, even with the profile set to private —
  // otherwise "View public profile" in your own menu is a dead link.
  if (!profile.is_public && profile.id !== viewerId) return null;
  if (profile.role !== "organization" && profile.role !== "scout") return null;

  const [{ data: org }, { data: scout }, { data: verified }] = await Promise.all(
    [
      supabase
        .from("organization_profiles")
        .select("org_type, age_groups, facilities")
        .eq("profile_id", profile.id)
        .maybeSingle(),
      supabase
        .from("scout_profiles")
        .select("organization_name, role_title, years_experience")
        .eq("profile_id", profile.id)
        .maybeSingle(),
      supabase
        .from("verifications")
        .select("id")
        .eq("subject_profile_id", profile.id)
        .eq("status", "approved")
        .limit(1),
    ],
  );

  // Only an organisation's own published listings, and only published ones —
  // drafts belong to whoever wrote them.
  const { data: listings } =
    profile.role === "organization"
      ? await supabase
          .from("opportunities")
          .select(
            "id, slug, title, type, description, city, region, starts_on, registration_deadline, age_min, age_max, is_published, organizer_id",
          )
          .eq("organizer_id", profile.id)
          .eq("is_published", true)
          .order("starts_on", { ascending: true, nullsFirst: false })
          .limit(12)
      : { data: [] };

  return {
    profile: {
      id: profile.id,
      handle: profile.handle,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
      bio: profile.bio,
      city: profile.city,
      region: profile.region,
      role: profile.role,
      isVerified: (verified ?? []).length > 0,
      orgType: org?.org_type ?? null,
      ageGroups: org?.age_groups ?? [],
      facilities: org?.facilities ?? [],
      organizationName: scout?.organization_name ?? null,
      roleTitle: scout?.role_title ?? null,
      yearsExperience: scout?.years_experience ?? null,
    },
    listings: (listings ?? []).map((listing) => ({
      ...listing,
      organizerName: profile.display_name,
    })),
  };
}

const POST_TYPE_LABEL: Record<(typeof POST_TYPES)[number], string> = {
  highlight: "Highlight",
  image: "Photo",
  achievement: "Achievement",
  match_result: "Match",
  training: "Training",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  if (!isSupabaseConfigured()) return { title: handle };

  const supabase = await createClient();
  const { data } = await supabase
    .from("public_players")
    .select("display_name, summary, city, region")
    .eq("handle", handle)
    .maybeSingle();

  if (!data) {
    // Might be a club, academy or scout rather than a player.
    const { data: org } = await supabase
      .from("profiles")
      .select("display_name, bio, city, role")
      .eq("handle", handle)
      .maybeSingle();

    if (!org || org.role === "player") return { title: "Profile not found" };

    return {
      title: org.display_name,
      description:
        org.bio ??
        `${org.display_name}${org.city ? ` — ${org.city}` : ""} on NextPlay.`,
    };
  }

  return {
    title: data.display_name,
    description:
      data.summary ??
      `${data.display_name}'s Sports ID${data.city ? ` — ${data.city}` : ""}.`,
  };
}

export default async function SportsIdPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  if (!isSupabaseConfigured()) notFound();

  const supabase = await createClient();

  // Public reads go through the view: no date of birth, no coordinates.
  const { data: player } = await supabase
    .from("public_players")
    .select("*")
    .eq("handle", handle)
    .maybeSingle();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // `public_players` is filtered to `role = 'player'`, so a club or scout handle
  // finds nothing there. They are linked from the opportunities list and from
  // every listing's organiser line, so falling through to a 404 was wrong —
  // render their page instead.
  if (!player) {
    const orgView = await loadOrgProfile(supabase, handle, user?.id ?? null);
    if (!orgView) notFound();

    return (
      <div className="min-h-dvh">
        <PublicHeader signedIn={Boolean(user)} />
        <OrgProfile profile={orgView.profile} listings={orgView.listings} />
      </div>
    );
  }

  const [
    { data: positions },
    { data: rawStats },
    { data: statDefinitions },
    { data: achievements },
    { data: history },
    { data: posts },
  ] = await Promise.all([
    supabase.from("positions").select("id, name").eq("sport_id", player.sport_id),
    supabase
      .from("player_stats")
      .select("id, stat_definition_id, value, season, source")
      .eq("player_id", player.id),
    supabase
      .from("stat_definitions")
      .select("id, label, format, sort_order")
      .eq("sport_id", player.sport_id)
      .order("sort_order"),
    supabase
      .from("achievements")
      .select("*")
      .eq("player_id", player.id)
      .order("achieved_on", { ascending: false, nullsFirst: false }),
    supabase
      .from("player_team_history")
      .select("id, team_id, role, started_on, ended_on")
      .eq("player_id", player.id)
      .order("started_on", { ascending: false, nullsFirst: false }),
    supabase
      .from("posts")
      .select("id, type, caption, created_at")
      .eq("author_id", player.id)
      .order("created_at", { ascending: false })
      .limit(24),
  ]);

  // Related rows are fetched by id rather than through embedded selects: the
  // hand-written schema types do not describe relationships, and two small
  // queries keep the result fully typed.
  const teamIds = (history ?? []).map((spell) => spell.team_id);
  const postIds = (posts ?? []).map((post) => post.id);

  const [{ data: teams }, { data: media }, viewerContext] = await Promise.all([
    teamIds.length
      ? supabase.from("teams").select("id, name, city").in("id", teamIds)
      : Promise.resolve({ data: [] as { id: string; name: string; city: string | null }[] }),
    postIds.length
      ? supabase
          .from("post_media")
          .select("id, post_id, media_type, storage_path, thumbnail_path, duration_seconds, sort_order")
          .in("post_id", postIds)
          .order("sort_order")
      : Promise.resolve({ data: [] as never[] }),
    loadViewerContext(supabase, user?.id, player.id),
  ]);

  const definitionById = new Map(
    (statDefinitions ?? []).map((definition) => [definition.id, definition]),
  );

  // flatMap rather than map+filter: dropping a stat whose definition is missing
  // is expressed by returning nothing, which keeps the result type non-nullable.
  const stats = (rawStats ?? [])
    .flatMap((stat) => {
      const definition = definitionById.get(stat.stat_definition_id);
      if (!definition) return [];
      return [
        {
          id: stat.id,
          label: definition.label,
          value: Number(stat.value),
          format: definition.format as string,
          source: stat.source,
          season: stat.season,
          sortOrder: definition.sort_order,
        } satisfies DisplayStat & { sortOrder: number },
      ];
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const teamById = new Map((teams ?? []).map((team) => [team.id, team]));
  const spells: TeamSpell[] = (history ?? []).map((spell) => ({
    id: spell.id,
    teamName: teamById.get(spell.team_id)?.name ?? "Unknown team",
    city: teamById.get(spell.team_id)?.city ?? null,
    role: spell.role,
    startedOn: spell.started_on,
    endedOn: spell.ended_on,
  }));

  const postById = new Map((posts ?? []).map((post) => [post.id, post]));
  const highlights: MediaItem[] = (media ?? []).flatMap((item) => {
    const url = mediaUrl(item.storage_path);
    if (!url) return [];
    const post = postById.get(item.post_id);
    return [
      {
        id: item.id,
        mediaType: item.media_type,
        url,
        thumbnailUrl: mediaUrl(item.thumbnail_path),
        label: post ? POST_TYPE_LABEL[post.type] : undefined,
        caption: post?.caption ?? null,
        durationSeconds: item.duration_seconds,
      } satisfies MediaItem,
    ];
  });

  const isSelf = user?.id === player.id;
  const positionName = (id: string | null) =>
    positions?.find((position) => position.id === id)?.name;

  return (
    <div className="min-h-dvh">
      <div className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-5">
          <Link href="/" aria-label="Home">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Button asChild variant="secondary" size="sm">
                <Link href="/home">Open app</Link>
              </Button>
            ) : (
              <Button asChild variant="primary" size="sm">
                <Link href="/signup">Get started</Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      <SportsIdHeader
        player={player}
        primaryPosition={positionName(player.primary_position_id)}
        secondaryPosition={positionName(player.secondary_position_id)}
        actions={
          isSelf ? (
            <Button asChild variant="secondary">
              <Link href="/settings">Edit profile</Link>
            </Button>
          ) : viewerContext.canScout ? (
            <ProfileActions
              playerId={player.id}
              initiallySaved={viewerContext.alreadySaved}
            />
          ) : user ? null : (
            <Button asChild variant="primary">
              <Link href="/signup?role=scout">Sign up to contact</Link>
            </Button>
          )
        }
      />

      <main className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="label-caps text-[11px] text-muted">Season record</h2>
        <div className="mt-4">
          <StatGrid stats={stats} />
        </div>

        <Tabs defaultValue="highlights" className="mt-14">
          <TabsList>
            <TabsTrigger value="highlights">
              Highlights ({highlights.length})
            </TabsTrigger>
            <TabsTrigger value="achievements">
              Achievements ({achievements?.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="teams">Teams ({spells.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="highlights" className="pt-8">
            {highlights.length === 0 ? (
              <EmptyState
                title="No highlights yet"
                description="Clips and match photos posted to the feed collect here."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {highlights.map((item) => (
                  <MediaTile key={item.id} item={item} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="achievements" className="pt-8">
            <AchievementList achievements={achievements ?? []} />
          </TabsContent>

          <TabsContent value="teams" className="pt-8">
            <TeamHistory spells={spells} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

/** Whether the viewer can act on this profile, and whether they already have. */
async function loadViewerContext(
  supabase: Awaited<ReturnType<typeof createClient>>,
  viewerId: string | undefined,
  playerId: string,
): Promise<{ canScout: boolean; alreadySaved: boolean }> {
  if (!viewerId || viewerId === playerId) {
    return { canScout: false, alreadySaved: false };
  }

  const { data: viewer } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", viewerId)
    .maybeSingle();

  const canScout =
    viewer?.role === "scout" || viewer?.role === "organization";
  if (!canScout) return { canScout: false, alreadySaved: false };

  const { data: lists } = await supabase
    .from("shortlists")
    .select("id")
    .eq("owner_id", viewerId);

  const listIds = (lists ?? []).map((list) => list.id);
  if (listIds.length === 0) return { canScout, alreadySaved: false };

  const { data: saved } = await supabase
    .from("shortlist_players")
    .select("player_id")
    .eq("player_id", playerId)
    .in("shortlist_id", listIds)
    .limit(1);

  return { canScout, alreadySaved: (saved?.length ?? 0) > 0 };
}
