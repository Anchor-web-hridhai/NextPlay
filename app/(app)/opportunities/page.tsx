import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Plus } from "lucide-react";

import {
  OpportunityCard,
  type OpportunityListItem,
} from "@/components/features/opportunities/opportunity-card";
import { Avatar } from "@/components/shared/avatar";
import { Chip } from "@/components/shared/chip";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { cn, formatLocation } from "@/lib/utils";

export const metadata: Metadata = { title: "Opportunities" };

const LISTING_COLUMNS =
  "id, slug, title, type, description, city, region, starts_on, registration_deadline, age_min, age_max, is_published, organizer_id, sport_id";

/**
 * The tabs a player actually thinks in.
 *
 * Each one is a saved filter over the same table, scoped by default to the
 * viewer's own sport and city — "near me" is the whole point, so it is the
 * default rather than something to configure.
 */
const TABS = [
  { key: "near", label: "Near me" },
  { key: "academies", label: "Academies" },
  { key: "competitions", label: "Competitions" },
  { key: "tournaments", label: "Tournaments" },
  { key: "sport", label: "My sport" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active: TabKey =
    TABS.find((entry) => entry.key === tab)?.key ?? "near";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, city, region")
    .eq("id", user.id)
    .maybeSingle();

  const isOrganizer = profile?.role === "organization";
  const city = profile?.city ?? null;

  // A player's sport scopes every tab. Scouts and clubs have no single sport,
  // so for them these filters simply do not narrow.
  const { data: playerProfile } = await supabase
    .from("player_profiles")
    .select("sport_id")
    .eq("profile_id", user.id)
    .maybeSingle();

  const sportId = playerProfile?.sport_id ?? null;

  let query = supabase
    .from("opportunities")
    .select(LISTING_COLUMNS)
    .eq("is_published", true)
    .order("starts_on", { ascending: true, nullsFirst: false })
    .limit(40);

  if (active === "near") {
    if (city) query = query.ilike("city", `%${city}%`);
    if (sportId) query = query.eq("sport_id", sportId);
  } else if (active === "academies") {
    query = query.in("type", ["trial", "program"]);
    if (sportId) query = query.eq("sport_id", sportId);
  } else if (active === "competitions") {
    query = query.eq("type", "tournament");
    if (city) query = query.ilike("city", `%${city}%`);
  } else if (active === "tournaments") {
    query = query.eq("type", "tournament");
  } else if (active === "sport") {
    if (sportId) query = query.eq("sport_id", sportId);
  }

  const [{ data: listings }, { data: mine }, { data: applications }] =
    await Promise.all([
      query,
      isOrganizer
        ? supabase
            .from("opportunities")
            .select(LISTING_COLUMNS)
            .eq("organizer_id", user.id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] as never[] }),
      supabase
        .from("opportunity_applications")
        .select("id, opportunity_id, status, created_at")
        .eq("player_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  // The academies tab also lists the clubs themselves, not only what they have
  // posted — "find a good academy near me" is a question about places, and a
  // club with nothing open this month is still worth knowing about.
  let academies: {
    profile_id: string;
    org_type: string | null;
    display_name: string;
    handle: string;
    avatar_url: string | null;
    city: string | null;
    region: string | null;
    is_public: boolean;
  }[] = [];

  if (active === "academies") {
    const { data: orgs } = await supabase
      .from("organization_profiles")
      .select("profile_id, org_type, profiles!inner(display_name, handle, avatar_url, city, region, is_public)")
      .limit(30);

    academies = (orgs ?? [])
      .map((org) => {
        const linked = org.profiles as unknown as {
          display_name: string;
          handle: string;
          avatar_url: string | null;
          city: string | null;
          region: string | null;
          is_public: boolean;
        };
        return {
          profile_id: org.profile_id,
          org_type: org.org_type,
          display_name: linked.display_name,
          handle: linked.handle,
          avatar_url: linked.avatar_url,
          city: linked.city,
          region: linked.region,
          is_public: linked.is_public,
        };
      })
      .filter((org) => org.is_public)
      // Same city first — the list is meant to answer "near me".
      .sort((a, b) => {
        const aNear = city && a.city === city ? 0 : 1;
        const bNear = city && b.city === city ? 0 : 1;
        return aNear - bNear;
      });
  }

  const allListings = [...(listings ?? []), ...(mine ?? [])];
  const organizerIds = Array.from(
    new Set(allListings.map((listing) => listing.organizer_id)),
  );

  const { data: organizers } = organizerIds.length
    ? await supabase
        .from("profiles")
        .select("id, display_name")
        .in("id", organizerIds)
    : { data: [] };

  const organizerName = new Map(
    (organizers ?? []).map((organizer) => [
      organizer.id,
      organizer.display_name,
    ]),
  );

  const decorate = (
    listing: (typeof allListings)[number],
  ): OpportunityListItem => ({
    ...listing,
    organizerName: organizerName.get(listing.organizer_id) ?? null,
  });

  const appliedIds = new Set(
    (applications ?? [])
      .filter((application) => application.status !== "withdrawn")
      .map((application) => application.opportunity_id),
  );

  const emptyCopy: Record<TabKey, { title: string; description: string }> = {
    near: {
      title: city ? `Nothing open in ${city} yet` : "Nothing open near you yet",
      description:
        "Try Tournaments or My sport to widen the search — new listings appear here as clubs publish them.",
    },
    academies: {
      title: "No academy listings for your sport yet",
      description: "Academies below are still worth a look.",
    },
    competitions: {
      title: city
        ? `No competitions in ${city} right now`
        : "No competitions near you right now",
      description: "The Tournaments tab shows everything, everywhere.",
    },
    tournaments: {
      title: "No tournaments listed yet",
      description: "Clubs and associations post them here as entries open.",
    },
    sport: {
      title: "Nothing for your sport yet",
      description: "New listings appear here as clubs publish them.",
    },
  };

  return (
    <div className="space-y-10">
      <SectionHeader
        align="left"
        eyebrow="Opportunities"
        title="Academies, trials and tournaments"
        description={
          city
            ? `Scoped to ${city} and your sport by default. Widen it with the tabs.`
            : "Posted by academies and clubs. Applications carry your Sports ID with them."
        }
        action={
          isOrganizer ? (
            <Button asChild variant="primary">
              <Link href="/opportunities/new">
                <Plus aria-hidden />
                Post an opportunity
              </Link>
            </Button>
          ) : undefined
        }
      />

      {/* Tabs are links, not state: the URL is the filter, so a tab can be
          shared and the back button behaves.

          They wrap rather than scroll sideways. A horizontally scrolling strip
          put "Tournaments" and "My sport" off the right edge of a phone with
          nothing to indicate they existed, which made the filter look like it
          did nothing. Five short labels cost one extra row; a hidden control
          costs the whole feature. */}
      <nav
        aria-label="Opportunity categories"
        className="flex flex-wrap gap-2"
      >
        {TABS.map((entry) => (
          <Link
            key={entry.key}
            href={`/opportunities?tab=${entry.key}`}
            aria-current={entry.key === active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-pill border px-4 text-[13px] transition-colors duration-[160ms]",
              entry.key === active
                ? "border-accent bg-accent/10 text-foreground"
                : "border-border text-muted hover:text-foreground",
            )}
          >
            {entry.label}
          </Link>
        ))}
      </nav>

      {isOrganizer && (mine ?? []).length > 0 && (
        <section>
          <h2 className="label-caps text-[11px] text-muted">Your listings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(mine ?? []).map((listing) => (
              <OpportunityCard
                key={listing.id}
                opportunity={decorate(listing)}
                href={`/o/${listing.slug}`}
                footer={
                  listing.is_published ? null : <Chip>Draft</Chip>
                }
              />
            ))}
          </div>
        </section>
      )}

      {active === "academies" && academies.length > 0 && (
        <section>
          <h2 className="label-caps text-[11px] text-muted">
            {city ? `Academies and clubs, ${city} first` : "Academies and clubs"}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {academies.map((academy) => (
              // `min-w-0` on the grid item itself: the club name below is
              // `truncate`, which is `white-space: nowrap`, and a nowrap string
              // sets the track's minimum size unless the item is allowed to
              // shrink. Without this a long club name widens the whole page.
              <li key={academy.profile_id} className="min-w-0">
                <Link
                  href={`/p/${academy.handle}`}
                  className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 transition-colors duration-[160ms] hover:border-foreground/20"
                >
                  <Avatar
                    src={academy.avatar_url}
                    name={academy.display_name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display font-semibold">
                      {academy.display_name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted">
                      <MapPin className="size-3 shrink-0" aria-hidden />
                      {formatLocation(academy.city, academy.region) ??
                        "Location not set"}
                    </p>
                  </div>
                  {academy.org_type && (
                    <Chip className="ml-auto shrink-0">{academy.org_type}</Chip>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="label-caps text-[11px] text-muted">
          {active === "academies" ? "Trials and programmes" : "Open now"}
        </h2>

        {(listings ?? []).length === 0 ? (
          <EmptyState
            className="mt-4"
            title={emptyCopy[active].title}
            description={emptyCopy[active].description}
          />
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(listings ?? []).map((listing) => (
              <OpportunityCard
                key={listing.id}
                opportunity={decorate(listing)}
                href={`/o/${listing.slug}`}
                footer={
                  appliedIds.has(listing.id) ? (
                    <Chip tone="accent">Applied</Chip>
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </section>

      {(applications ?? []).length > 0 && (
        <section>
          <h2 className="label-caps text-[11px] text-muted">
            Your applications
          </h2>
          <ul className="mt-4 divide-y divide-border overflow-hidden rounded-card border border-border">
            {(applications ?? []).map((application) => {
              const listing = allListings.find(
                (item) => item.id === application.opportunity_id,
              );
              return (
                <li
                  key={application.id}
                  className="flex flex-wrap items-center gap-3 bg-surface p-4"
                >
                  <span className="font-display font-semibold">
                    {listing ? (
                      <Link
                        href={`/o/${listing.slug}`}
                        className="hover:underline"
                      >
                        {listing.title}
                      </Link>
                    ) : (
                      "Listing no longer available"
                    )}
                  </span>
                  <Chip className="ml-auto">{application.status}</Chip>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
