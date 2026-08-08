import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Lock } from "lucide-react";
import { redirect } from "next/navigation";

import { Callout } from "@/components/shared/callout";
import { Chip } from "@/components/shared/chip";
import { SectionHeader } from "@/components/shared/section-header";
import {
  MEDICAL_DISCLAIMER,
  PREVENTION,
  RECOVERY,
  RED_FLAGS,
  topicsFor,
} from "@/lib/content/recovery";
import { PlanPreviewBar } from "@/components/shared/plan-preview-bar";
import { currentTier, hasAccess } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Recovery",
  description: "Preventing injuries, and coming back properly from them.",
};

const TABS = [
  { key: "prevent", label: "Prevention" },
  { key: "recover", label: "Recovery" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default async function RecoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; preview?: string }>;
}) {
  const params = await searchParams;
  const active: TabKey =
    TABS.find((entry) => entry.key === params.tab)?.key ?? "prevent";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: playerProfile } = await supabase
    .from("player_profiles")
    .select("sports(slug)")
    .eq("profile_id", user.id)
    .maybeSingle();

  const sportSlug =
    (playerProfile?.sports as unknown as { slug: string } | null)?.slug ?? null;

  const plan = currentTier(params.preview);
  const topics = topicsFor(active === "prevent" ? PREVENTION : RECOVERY, sportSlug);

  return (
    <div className="space-y-8">
      {params.preview && <PlanPreviewBar tier={plan} path="/recovery" />}

      <SectionHeader
        align="left"
        eyebrow="Recovery"
        title="Staying fit, and getting back properly"
        description="Injury prevention, load, and what to do when something goes wrong."
      />

      {/* Red flags sit above the tabs and are never gated. If a player opens
          this page because something just happened, this is the part that
          matters and it should not be one click away. */}
      <section className="rounded-card border border-danger/40 bg-danger/5 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <AlertTriangle className="size-5 text-danger" aria-hidden />
          Stop and get seen if any of this applies
        </h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {RED_FLAGS.map((flag) => (
            <li key={flag} className="flex gap-2 text-sm text-muted">
              <span aria-hidden className="text-danger">
                —
              </span>
              {flag}
            </li>
          ))}
        </ul>
      </section>

      <Callout tone="warning" title="This is not medical advice">
        {MEDICAL_DISCLAIMER}
      </Callout>

      <nav aria-label="Recovery sections" className="flex gap-1">
        {TABS.map((entry) => (
          <Link
            key={entry.key}
            href={`/recovery?tab=${entry.key}`}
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

      <ul className="space-y-4">
        {topics.map((topic) => {
          const unlocked = hasAccess(plan, topic.tier);
          return (
            <li
              key={topic.key}
              className="rounded-card border border-border bg-surface p-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold">
                  {topic.title}
                </h2>
                {topic.sports.length > 0 && (
                  <Chip>{topic.sports.join(", ")}</Chip>
                )}
                {!unlocked && (
                  <Chip tone="accent">
                    <Lock className="mr-1 inline size-3" aria-hidden />
                    {topic.tier}
                  </Chip>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-muted">
                {topic.summary}
              </p>

              {unlocked ? (
                <ul className="mt-4 space-y-2">
                  {topic.points.map((point) => (
                    <li key={point} className="flex gap-2.5 text-sm text-muted">
                      <span aria-hidden className="text-accent">
                        —
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-muted">
                  Included in {topic.tier}.{" "}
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
    </div>
  );
}
