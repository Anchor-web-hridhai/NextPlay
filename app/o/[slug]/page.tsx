import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Users } from "lucide-react";

import {
  ApplicationRow,
  type ApplicationRowData,
} from "@/components/features/opportunities/application-row";
import { ApplyPanel } from "@/components/features/opportunities/apply-panel";
import { Chip } from "@/components/shared/chip";
import { EmptyState } from "@/components/shared/empty-state";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { formatLocation } from "@/lib/utils";

export const dynamic = "force-dynamic";

function formatDate(value: string | null): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isSupabaseConfigured()) return { title: "Opportunity" };

  const supabase = await createClient();
  const { data } = await supabase
    .from("opportunities")
    .select("title, description")
    .eq("slug", slug)
    .maybeSingle();

  return {
    title: data?.title ?? "Opportunity",
    description: data?.description ?? undefined,
  };
}

export default async function OpportunityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isSupabaseConfigured()) notFound();

  const supabase = await createClient();

  // The select policy returns published listings to anyone, and unpublished
  // ones only to their organizer — so a draft 404s for everybody else.
  const { data: opportunity } = await supabase
    .from("opportunities")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!opportunity) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isOrganizer = user?.id === opportunity.organizer_id;

  const [{ data: organizer }, { data: viewer }, { data: myApplication }, { data: savedRow }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, handle, city, region")
        .eq("id", opportunity.organizer_id)
        .maybeSingle(),
      user
        ? supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
        : Promise.resolve({ data: null }),
      user
        ? supabase
            .from("opportunity_applications")
            .select("id, status")
            .eq("opportunity_id", opportunity.id)
            .eq("player_id", user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      user
        ? supabase
            .from("saved_opportunities")
            .select("opportunity_id")
            .eq("opportunity_id", opportunity.id)
            .eq("profile_id", user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  let applications: ApplicationRowData[] = [];
  if (isOrganizer) {
    const { data: rows } = await supabase
      .from("opportunity_applications")
      .select("id, player_id, status, note, created_at")
      .eq("opportunity_id", opportunity.id)
      .order("created_at", { ascending: false });

    const playerIds = (rows ?? []).map((row) => row.player_id);
    const { data: players } = playerIds.length
      ? await supabase.from("public_players").select("*").in("id", playerIds)
      : { data: [] };

    const playerById = new Map(
      (players ?? []).map((player) => [player.id, player]),
    );

    applications = (rows ?? []).map((row) => {
      const player = playerById.get(row.player_id);
      return {
        id: row.id,
        status: row.status,
        note: row.note,
        createdAt: row.created_at,
        player: player
          ? {
              handle: player.handle,
              displayName: player.display_name,
              avatarUrl: player.avatar_url,
              age: player.age,
              city: player.city,
              level: player.level,
              isVerified: player.is_verified,
              isMinor: player.is_minor,
            }
          : null,
      };
    });
  }

  const location = formatLocation(opportunity.city, opportunity.region);
  const deadline = formatDate(opportunity.registration_deadline);
  const deadlinePassed = Boolean(
    opportunity.registration_deadline &&
      new Date(opportunity.registration_deadline) < new Date(),
  );
  const ageBand =
    opportunity.age_min && opportunity.age_max
      ? `${opportunity.age_min}–${opportunity.age_max}`
      : opportunity.age_min
        ? `${opportunity.age_min}+`
        : opportunity.age_max
          ? `Up to ${opportunity.age_max}`
          : null;

  return (
    <div className="min-h-dvh">
      <div className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-5">
          <Link href="/" aria-label="Home">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="secondary" size="sm">
              <Link href={user ? "/opportunities" : "/signup"}>
                {user ? "All opportunities" : "Get started"}
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <header className="border-b border-border bg-surface">
        <div className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
          <div className="flex flex-wrap gap-2">
            <Chip tone="accent">{opportunity.type}</Chip>
            {ageBand && <Chip>{ageBand}</Chip>}
            {!opportunity.is_published && <Chip>Draft — only you can see this</Chip>}
          </div>

          <h1 className="display-hero mt-7 text-4xl sm:text-6xl">
            {opportunity.title}
          </h1>

          {organizer && (
            <p className="mt-5 text-muted">
              Posted by{" "}
              <Link
                href={`/p/${organizer.handle}`}
                className="text-foreground underline underline-offset-4"
              >
                {organizer.display_name}
              </Link>
            </p>
          )}

          <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted">
            {location && (
              <div className="flex items-center gap-2">
                <MapPin className="size-4" aria-hidden />
                <dt className="sr-only">Location</dt>
                <dd>{location}</dd>
              </div>
            )}
            {opportunity.starts_on && (
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4" aria-hidden />
                <dt className="sr-only">Starts</dt>
                <dd>{formatDate(opportunity.starts_on)}</dd>
              </div>
            )}
            {deadline && (
              <div className="flex items-center gap-2">
                <Users className="size-4" aria-hidden />
                <dt className="sr-only">Registration deadline</dt>
                <dd>Apply by {deadline}</dd>
              </div>
            )}
          </dl>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-10 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-10">
          {opportunity.description && (
            <section>
              <h2 className="label-caps text-[11px] text-muted">About</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed">
                {opportunity.description}
              </p>
            </section>
          )}

          {opportunity.requirements && (
            <section>
              <h2 className="label-caps text-[11px] text-muted">Requirements</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">
                {opportunity.requirements}
              </p>
            </section>
          )}

          {isOrganizer && (
            <section>
              <h2 className="label-caps text-[11px] text-muted">
                Applications ({applications.length})
              </h2>
              {applications.length === 0 ? (
                <EmptyState
                  className="mt-3"
                  title="No applications yet"
                  description="They appear here the moment a player applies."
                />
              ) : (
                <ul className="mt-3 divide-y divide-border overflow-hidden rounded-card border border-border">
                  {applications.map((application) => (
                    <ApplicationRow key={application.id} application={application} />
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="rounded-card border border-border bg-surface p-5">
            {!user ? (
              <>
                <h2 className="section-title text-lg">Apply</h2>
                <p className="mt-2 text-sm text-muted">
                  Create a Sports ID and apply in a couple of minutes.
                </p>
                <Button asChild variant="primary" block className="mt-4">
                  <Link href="/signup">Create an account</Link>
                </Button>
              </>
            ) : isOrganizer ? (
              <>
                <h2 className="section-title text-lg">Your listing</h2>
                <p className="mt-2 text-sm text-muted">
                  {opportunity.is_published
                    ? "This is live and accepting applications."
                    : "This is a draft. Publish it to accept applications."}
                </p>
              </>
            ) : viewer?.role === "player" ? (
              <>
                <h2 className="section-title text-lg">Apply</h2>
                <div className="mt-4">
                  <ApplyPanel
                    opportunityId={opportunity.id}
                    existingApplication={myApplication}
                    initiallySaved={Boolean(savedRow)}
                    deadlinePassed={deadlinePassed}
                  />
                </div>
              </>
            ) : (
              <>
                <h2 className="section-title text-lg">Player listing</h2>
                <p className="mt-2 text-sm text-muted">
                  Applications come from player accounts. Scouts and clubs can
                  share this link with anyone they think should apply.
                </p>
              </>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
