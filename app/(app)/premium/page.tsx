import type { Metadata } from "next";
import Link from "next/link";
import { Check, Lock } from "lucide-react";
import { redirect } from "next/navigation";

import { Callout } from "@/components/shared/callout";
import { Chip } from "@/components/shared/chip";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { PlanPreviewBar } from "@/components/shared/plan-preview-bar";
import {
  FEATURES,
  PLANS,
  PROFILE_BOOST,
  currentTier,
  formatPrice,
  hasAccess,
} from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/domain";

export const metadata: Metadata = { title: "Plans" };

const NEVER_PAID_FOR = [
  "Appearing in a scout's search results",
  "Ranking above another player in a filter",
  "Verification — reviews are free on every plan",
  "Applying to trials, camps and programmes",
];

export default async function PremiumPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const role = (profile?.role ?? "player") as UserRole;
  const plan = currentTier(params.preview);

  // Only the features that apply to this person. A scout has no use for a list
  // of recovery guidance they cannot see the point of.
  const relevant = FEATURES.filter(
    (feature) => feature.audience === role || feature.audience === "all",
  );

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      {params.preview && <PlanPreviewBar tier={plan} path="/premium" />}

      <SectionHeader
        align="left"
        eyebrow="Plans"
        title="Coaching, not queue-jumping"
        description="Basic is ₹99 a month and Premium ₹129. Neither buys visibility."
      />

      <Callout title="Billing is not connected in this deployment">
        <p>
          No payment provider is wired up, so there is nothing to charge and no
          checkout to complete. Every account is on Free. The plans below show
          the shape of the tiers; the entitlement lives on the profile once a
          provider is attached.
        </p>
      </Callout>

      <div className="grid gap-4 sm:grid-cols-3">
        {PLANS.map((tierPlan) => (
          <div
            key={tierPlan.tier}
            className={cn(
              "rounded-card border bg-surface p-5",
              tierPlan.tier === plan ? "border-accent/40" : "border-border",
            )}
          >
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">{tierPlan.name}</h2>
              {tierPlan.tier === plan && <Chip tone="accent">Current</Chip>}
            </div>
            <p className="mt-3 stat-figure text-2xl">
              {formatPrice(tierPlan.priceMinor)}
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              {tierPlan.blurb}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-card border border-border bg-surface p-6">
        <h2 className="section-title text-xl">
          What you get as a {role === "player" ? "player" : role}
        </h2>
        <ul className="mt-5 space-y-3">
          {relevant.map((feature) => {
            const unlocked = hasAccess(plan, feature.tier);
            return (
              <li key={feature.key} className="flex gap-2.5 text-sm">
                {unlocked ? (
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-accent"
                    aria-hidden
                  />
                ) : (
                  <Lock
                    className="mt-0.5 size-4 shrink-0 text-subtle"
                    aria-hidden
                  />
                )}
                <span className={unlocked ? undefined : "text-muted"}>
                  {feature.label}
                  {!unlocked && (
                    <span className="ml-2 text-[11px] uppercase tracking-wide text-accent">
                      {feature.tier}
                    </span>
                  )}
                  {feature.detail && (
                    <span className="mt-0.5 block text-[13px] leading-relaxed text-subtle">
                      {feature.detail}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-card border border-border p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="section-title text-xl">{PROFILE_BOOST.name}</h2>
          <p className="stat-figure text-2xl">
            {formatPrice(PROFILE_BOOST.priceMinor)}
          </p>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {PROFILE_BOOST.blurb} It changes the order results appear in, never
          the filters — a scout looking for a 16-year-old winger will not be
          shown a 21-year-old keeper because somebody paid.
        </p>
      </section>

      <section className="rounded-card border border-border p-6">
        <h2 className="section-title text-xl">What money never buys</h2>
        <p className="mt-2 text-sm text-muted">
          A player&rsquo;s chance of being seen should not depend on what they
          can pay, so none of this is for sale on {BRAND.name}.
        </p>
        <ul className="mt-5 space-y-2.5">
          {NEVER_PAID_FOR.map((item) => (
            <li key={item} className="text-sm text-muted">
              — {item}
            </li>
          ))}
        </ul>
      </section>

      {role === "player" && (
        <Button asChild variant="secondary">
          <Link href="/coach">Open Coach</Link>
        </Button>
      )}
    </div>
  );
}
