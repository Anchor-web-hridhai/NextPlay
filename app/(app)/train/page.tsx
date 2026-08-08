import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Lock } from "lucide-react";
import { redirect } from "next/navigation";

import { Callout } from "@/components/shared/callout";
import { Chip } from "@/components/shared/chip";
import { SectionHeader } from "@/components/shared/section-header";
import { SportIcon } from "@/components/shared/sport-icon";
import {
  DIFFICULTY_LABEL,
  contentFor,
  youtubeSearchUrl,
} from "@/lib/content/training";
import { PlanPreviewBar } from "@/components/shared/plan-preview-bar";
import { currentTier, hasAccess } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Train",
  description: "Techniques, drills and tutorials for your sport.",
};

const SECTIONS = [
  { key: "techniques", label: "Skills and moves" },
  { key: "drills", label: "Drills" },
  { key: "tips", label: "Tips" },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];

export default async function TrainPage({
  searchParams,
}: {
  searchParams: Promise<{ sport?: string; section?: string; preview?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: playerProfile } = await supabase
    .from("player_profiles")
    .select("sport_id, sports(slug, name)")
    .eq("profile_id", user.id)
    .maybeSingle();

  const linkedSport = playerProfile?.sports as unknown as
    | { slug: string; name: string }
    | null;

  // The player's own sport is the default view; the toggle exists because
  // plenty of people play both and coaching ideas cross over.
  const sportSlug = params.sport ?? linkedSport?.slug ?? "football";
  const content = contentFor(sportSlug);

  const section: SectionKey =
    SECTIONS.find((entry) => entry.key === params.section)?.key ?? "techniques";

  const plan = currentTier(params.preview);

  return (
    <div className="space-y-8">
      {params.preview && <PlanPreviewBar tier={plan} path="/train" />}

      <SectionHeader
        align="left"
        eyebrow="Train"
        title="Skills, drills and where to watch them"
        description="Techniques broken down, the mistake most players make, and a place to see each one done properly."
      />

      {/* Sport switch, with the same symbols used in onboarding so the two
          screens are obviously talking about the same thing. */}
      <div className="flex gap-3">
        {(["football", "basketball"] as const).map((slug) => {
          const selected = slug === sportSlug;
          return (
            <Link
              key={slug}
              href={`/train?sport=${slug}&section=${section}`}
              aria-current={selected ? "page" : undefined}
              className={cn(
                "flex flex-1 items-center gap-3 rounded-card border p-4 transition-colors duration-[160ms]",
                selected
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-muted hover:border-foreground/25 hover:text-foreground",
              )}
            >
              <SportIcon slug={slug} className="size-7" />
              <span
                className={cn(
                  "label-caps text-[12px]",
                  selected ? "text-foreground" : undefined,
                )}
              >
                {slug === "football" ? "Football" : "Basketball"}
              </span>
            </Link>
          );
        })}
      </div>

      <nav
        aria-label="Training sections"
        className="flex flex-wrap gap-2"
      >
        {SECTIONS.map((entry) => (
          <Link
            key={entry.key}
            href={`/train?sport=${sportSlug}&section=${entry.key}`}
            aria-current={entry.key === section ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-pill border px-4 text-[13px] transition-colors duration-[160ms]",
              entry.key === section
                ? "border-accent bg-accent/10 text-foreground"
                : "border-border text-muted hover:text-foreground",
            )}
          >
            {entry.label}
          </Link>
        ))}
      </nav>

      {section === "techniques" && (
        <ul className="grid gap-4 lg:grid-cols-2">
          {content.techniques.map((technique) => {
            const unlocked = hasAccess(plan, technique.tier);
            return (
              <li
                key={technique.key}
                className="flex flex-col rounded-card border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-semibold">
                    {technique.name}
                  </h2>
                  <Chip>{DIFFICULTY_LABEL[technique.difficulty]}</Chip>
                  {!unlocked && (
                    <Chip tone="accent">
                      <Lock className="mr-1 inline size-3" aria-hidden />
                      {technique.tier}
                    </Chip>
                  )}
                </div>

                {unlocked ? (
                  <>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {technique.summary}
                    </p>
                    <p className="mt-3 rounded-input border border-border px-3 py-2 text-[13px] leading-relaxed text-muted">
                      <span className="label-caps text-[10px] text-accent">
                        Most common mistake
                      </span>
                      <span className="mt-1 block">
                        {technique.commonMistake}
                      </span>
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    Included in {technique.tier}.{" "}
                    <Link href="/premium" className="underline">
                      See plans
                    </Link>
                    .
                  </p>
                )}

                {technique.forPositions.length > 0 && (
                  <p className="mt-3 flex flex-wrap gap-1.5">
                    {technique.forPositions.map((position) => (
                      <Chip key={position}>{position}</Chip>
                    ))}
                  </p>
                )}

                {unlocked && (
                  <a
                    href={youtubeSearchUrl(technique.videoQuery)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-accent underline-offset-4 hover:underline"
                  >
                    Watch it done properly
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {section === "drills" && (
        <ul className="grid gap-4 lg:grid-cols-2">
          {content.drills.map((drill) => {
            const unlocked = hasAccess(plan, drill.tier);
            return (
              <li
                key={drill.key}
                className="rounded-card border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-semibold">
                    {drill.name}
                  </h2>
                  <Chip>{drill.minutes} min</Chip>
                  {!unlocked && <Chip tone="accent">{drill.tier}</Chip>}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {drill.summary}
                </p>
                {unlocked ? (
                  <ol className="mt-4 space-y-2">
                    {drill.steps.map((step, index) => (
                      <li key={step} className="flex gap-3 text-sm">
                        <span className="index-badge shrink-0">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="text-muted">{step}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-4 text-sm text-muted">
                    Included in {drill.tier}.{" "}
                    <Link href="/premium" className="underline">
                      See plans
                    </Link>
                    .
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {section === "tips" && (
        <ul className="space-y-4">
          {content.tips.map((tip) => {
            const unlocked = hasAccess(plan, tip.tier);
            return (
              <li
                key={tip.key}
                className="rounded-card border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-semibold">
                    {tip.title}
                  </h2>
                  {!unlocked && <Chip tone="accent">{tip.tier}</Chip>}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {unlocked ? (
                    tip.body
                  ) : (
                    <>
                      Included in {tip.tier}.{" "}
                      <Link href="/premium" className="underline">
                        See plans
                      </Link>
                      .
                    </>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <Callout>
        Video links open a YouTube search for the technique rather than one fixed
        clip. Coaching gets re-recorded and better versions get posted, and a
        search keeps finding them long after a single link would have died.
      </Callout>
    </div>
  );
}
