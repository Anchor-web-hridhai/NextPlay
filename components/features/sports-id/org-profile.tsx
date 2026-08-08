import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";

import {
  OpportunityCard,
  type OpportunityListItem,
} from "@/components/features/opportunities/opportunity-card";
import { Avatar } from "@/components/shared/avatar";
import { Chip } from "@/components/shared/chip";
import { EmptyState } from "@/components/shared/empty-state";
import { formatLocation } from "@/lib/utils";

export type OrgProfileView = {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  region: string | null;
  role: "scout" | "organization";
  isVerified: boolean;
  /** Academy or club. Null for scouts. */
  orgType: string | null;
  ageGroups: string[];
  facilities: string[];
  /** Scout only. */
  organizationName: string | null;
  roleTitle: string | null;
  yearsExperience: number | null;
};

/**
 * The public page for a club, academy or scout.
 *
 * These accounts were linked from the opportunities list long before they had
 * anywhere to land: `/p/[handle]` read from `public_players`, which is filtered
 * to `role = 'player'`, so every academy link resolved to nothing and fell
 * through to the 404 page. A player deciding whether to travel to a trial
 * should be able to look at who is running it.
 *
 * Deliberately narrower than a Sports ID. There is no stat grid and no age,
 * because an organisation does not have either, and the contact email on a club
 * record is not shown here — applying through a listing is the route in.
 */
export function OrgProfile({
  profile,
  listings,
}: {
  profile: OrgProfileView;
  listings: OpportunityListItem[];
}) {
  const location = formatLocation(profile.city, profile.region);
  const isScout = profile.role === "scout";

  return (
    <>
      <header className="border-b border-border bg-surface-2">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
          <div className="flex flex-wrap items-center gap-2">
            {profile.orgType && <Chip tone="accent">{profile.orgType}</Chip>}
            {isScout && <Chip tone="accent">Scout</Chip>}
            {profile.isVerified && <Chip>Verified</Chip>}
          </div>

          <h1 className="display-hero mt-5 text-4xl sm:text-6xl">
            {profile.display_name}
          </h1>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Avatar
              src={profile.avatar_url}
              name={profile.display_name}
              size="lg"
            />
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="flex items-center gap-1.5 font-display font-semibold">
                @{profile.handle}
                {profile.isVerified && (
                  <BadgeCheck
                    className="size-4 shrink-0 text-accent"
                    aria-label="Verified"
                  />
                )}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                {location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" aria-hidden />
                    {location}
                  </span>
                )}
                {isScout && profile.organizationName && (
                  <span>
                    {profile.roleTitle
                      ? `${profile.roleTitle}, ${profile.organizationName}`
                      : profile.organizationName}
                  </span>
                )}
                {isScout && profile.yearsExperience !== null && (
                  <span>{profile.yearsExperience} yrs scouting</span>
                )}
              </p>
            </div>
          </div>

          {profile.bio && (
            <p className="mt-8 max-w-2xl leading-relaxed text-muted">
              {profile.bio}
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-12">
        {(profile.ageGroups.length > 0 || profile.facilities.length > 0) && (
          <section className="mb-12 grid gap-6 sm:grid-cols-2">
            {profile.ageGroups.length > 0 && (
              <div>
                <h2 className="label-caps text-[11px] text-muted">
                  Age groups
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.ageGroups.map((group) => (
                    <Chip key={group}>{group}</Chip>
                  ))}
                </div>
              </div>
            )}
            {profile.facilities.length > 0 && (
              <div>
                <h2 className="label-caps text-[11px] text-muted">
                  Facilities
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.facilities.map((facility) => (
                    <Chip key={facility}>{facility}</Chip>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {!isScout && (
          <section>
            <h2 className="section-title text-xl">Open opportunities</h2>
            {listings.length === 0 ? (
              <EmptyState
                className="mt-4"
                title="Nothing open right now"
                description="Trials, camps and tournaments appear here as this club publishes them."
              />
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <OpportunityCard
                    key={listing.id}
                    opportunity={listing}
                    href={`/o/${listing.slug}`}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {isScout && (
          <section className="rounded-card border border-border bg-surface p-6">
            <h2 className="section-title text-xl">Getting in touch</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
              Scouts contact players, not the other way around, and any approach
              to an under-18 requires an approved scout verification on this
              account. If you are a player, the way to be seen is to keep your
              Sports ID current and apply to listings.
            </p>
            <p className="mt-4">
              <Link href="/go-pro?tab=noticed" className="text-accent underline">
                How scouts actually assess players
              </Link>
            </p>
          </section>
        )}
      </main>
    </>
  );
}
