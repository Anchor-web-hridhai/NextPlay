import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Lock, MapPin } from "lucide-react";
import { redirect } from "next/navigation";

import { ScoutContactButton } from "@/components/features/gopro/scout-contact-button";
import { Avatar } from "@/components/shared/avatar";
import { Callout } from "@/components/shared/callout";
import { Chip } from "@/components/shared/chip";
import { SectionHeader } from "@/components/shared/section-header";
import {
  GET_NOTICED,
  MINOR_CONTACT_NOTICE,
  PATHWAY,
} from "@/lib/content/gopro";
import { PlanPreviewBar } from "@/components/shared/plan-preview-bar";
import { currentTier, hasAccess } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { cn, formatLocation, isMinor } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Go Pro",
  description: "The pathway, how scouts actually assess you, and who to talk to.",
};

const TABS = [
  { key: "pathway", label: "The pathway" },
  { key: "noticed", label: "Get noticed" },
  { key: "scouts", label: "Pro scouts" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default async function GoProPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; preview?: string }>;
}) {
  const params = await searchParams;
  const active: TabKey =
    TABS.find((entry) => entry.key === params.tab)?.key ?? "pathway";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, date_of_birth")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "player") redirect("/home");

  const viewerIsMinor = isMinor(profile?.date_of_birth ?? null);
  const plan = currentTier(params.preview);

  // Only verified scouts appear here. An unverified account can still exist and
  // be messaged from a profile, but a directory that invites players to reach
  // out to strangers has a higher bar than a search result does.
  let scouts: {
    id: string;
    display_name: string;
    handle: string;
    avatar_url: string | null;
    city: string | null;
    region: string | null;
    organization_name: string | null;
    role_title: string | null;
    years_experience: number | null;
  }[] = [];

  if (active === "scouts") {
    const { data: verified } = await supabase
      .from("verifications")
      .select("subject_profile_id")
      .eq("type", "scout")
      .eq("status", "approved");

    const verifiedIds = (verified ?? []).map((row) => row.subject_profile_id);

    if (verifiedIds.length > 0) {
      const { data: rows } = await supabase
        .from("profiles")
        .select(
          "id, display_name, handle, avatar_url, city, region, scout_profiles(organization_name, role_title, years_experience)",
        )
        .in("id", verifiedIds)
        .eq("is_public", true);

      scouts = (rows ?? []).map((row) => {
        const scoutProfile = row.scout_profiles as unknown as {
          organization_name: string | null;
          role_title: string | null;
          years_experience: number | null;
        } | null;
        return {
          id: row.id,
          display_name: row.display_name,
          handle: row.handle,
          avatar_url: row.avatar_url,
          city: row.city,
          region: row.region,
          organization_name: scoutProfile?.organization_name ?? null,
          role_title: scoutProfile?.role_title ?? null,
          years_experience: scoutProfile?.years_experience ?? null,
        };
      });
    }
  }

  return (
    <div className="space-y-8">
      {params.preview && <PlanPreviewBar tier={plan} path="/go-pro" />}

      <SectionHeader
        align="left"
        eyebrow="Go Pro"
        title="Reaching the top, and being seen on the way"
        description="What the pathway actually looks like, how scouts assess you, and the people worth talking to."
      />

      <nav aria-label="Go Pro sections" className="flex flex-wrap gap-1">
        {TABS.map((entry) => (
          <Link
            key={entry.key}
            href={`/go-pro?tab=${entry.key}`}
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

      {!hasAccess(plan, "premium") && (
        <Callout tone="warning" title="This section is part of Premium">
          <p>
            Billing is not connected in this deployment, so nothing can be
            charged and nothing is locked. Everything below is readable — the
            plan badges show where it would sit.{" "}
            <Link href="/premium" className="underline">
              See plans
            </Link>
            .
          </p>
        </Callout>
      )}

      {active === "pathway" && (
        <ol className="space-y-4">
          {PATHWAY.map((stage, index) => (
            <li
              key={stage.key}
              className="rounded-card border border-border bg-surface p-6"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="index-badge">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h2 className="font-display text-lg font-semibold">
                  {stage.title}
                </h2>
                <Chip>{stage.ages}</Chip>
                {!hasAccess(plan, stage.tier) && (
                  <Chip tone="accent">
                    <Lock className="mr-1 inline size-3" aria-hidden />
                    {stage.tier}
                  </Chip>
                )}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {stage.summary}
              </p>
              <ul className="mt-4 space-y-2">
                {stage.focus.map((point) => (
                  <li key={point} className="flex gap-2.5 text-sm text-muted">
                    <span aria-hidden className="text-accent">
                      —
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}

      {active === "noticed" && (
        <ul className="grid gap-4 lg:grid-cols-2">
          {GET_NOTICED.map((item) => (
            <li
              key={item.key}
              className="rounded-card border border-border bg-surface p-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold">
                  {item.title}
                </h2>
                {!hasAccess(plan, item.tier) && (
                  <Chip tone="accent">{item.tier}</Chip>
                )}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
      )}

      {active === "scouts" && (
        <>
          {viewerIsMinor && (
            <Callout tone="warning" title="Before you message anyone">
              {MINOR_CONTACT_NOTICE}
            </Callout>
          )}

          {scouts.length === 0 ? (
            <Callout>
              No scouts have completed verification on this deployment yet. Only
              verified scouts are listed here — an approved record is what makes
              a name in this directory mean anything.
            </Callout>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {scouts.map((scout) => (
                <li
                  key={scout.id}
                  className="flex flex-col rounded-card border border-border bg-surface p-5"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={scout.avatar_url}
                      name={scout.display_name}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-display font-semibold">
                        <Link
                          href={`/p/${scout.handle}`}
                          className="truncate hover:underline"
                        >
                          {scout.display_name}
                        </Link>
                        <BadgeCheck
                          className="size-4 shrink-0 text-accent"
                          aria-label="Verified scout"
                        />
                      </p>
                      {scout.organization_name && (
                        <p className="truncate text-[13px] text-muted">
                          {scout.role_title
                            ? `${scout.role_title}, ${scout.organization_name}`
                            : scout.organization_name}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 flex flex-wrap items-center gap-3 text-[13px] text-muted">
                    {formatLocation(scout.city, scout.region) && (
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden />
                        {formatLocation(scout.city, scout.region)}
                      </span>
                    )}
                    {scout.years_experience !== null && (
                      <span>{scout.years_experience} yrs scouting</span>
                    )}
                  </p>

                  <div className="mt-4">
                    <ScoutContactButton
                      scoutId={scout.id}
                      scoutName={scout.display_name}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
