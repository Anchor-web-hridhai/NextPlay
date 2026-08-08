import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";

import { MarketingHeader } from "@/components/marketing/marketing-header";
import { Chip } from "@/components/shared/chip";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import {
  FEATURES,
  PLANS,
  PROFILE_BOOST,
  formatPrice,
  type Tier,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Being findable is free. Basic is ₹99 a month, Premium ₹129 — neither buys rank in a scout's search results.",
};

/**
 * Only the free plan has anything to click.
 *
 * The paid buttons used to link to `/signup?plan=basic`, which created a free
 * account and silently dropped the plan — there is no payment provider
 * attached, so nothing could have charged for it. A button that takes money in
 * its label and quietly gives you the free tier is worse than one that admits
 * it is not ready.
 */
const CTA: Record<Tier, { label: string; href: string } | null> = {
  free: { label: "Create an account", href: "/signup" },
  basic: null,
  premium: null,
};

/**
 * What each plan adds over the one before it.
 *
 * Listing only the delta is the honest way to show a ladder — repeating the free
 * features under Premium would pad the column and hide how little the money
 * actually changes about being seen.
 */
function additionsFor(tier: Tier) {
  return FEATURES.filter((feature) => feature.tier === tier);
}

export default function PricingPage() {
  return (
    <>
      <MarketingHeader />

      <main className="mx-auto max-w-6xl px-5 pb-24 pt-8">
        <div className="max-w-2xl">
          <p className="label-caps text-[11px] text-muted">Pricing</p>
          <h1 className="mt-3 text-4xl font-bold leading-[1.1] sm:text-5xl">
            Being findable is free.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-muted">
            A player&rsquo;s chance of being seen should not depend on what they
            can pay. Your Sports ID, your highlights, every trial you apply to
            and every scout search you appear in cost nothing, permanently. The
            paid tiers buy coaching, recovery and analysis — never rank.
          </p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const additions = additionsFor(plan.tier);
            const emphasised = plan.tier === "premium";

            return (
              <section
                key={plan.tier}
                className={cn(
                  "flex flex-col rounded-card border bg-surface p-7",
                  emphasised ? "border-accent/40" : "border-border",
                )}
              >
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-semibold">{plan.name}</h2>
                  {plan.tier === "basic" && <Chip>Most popular</Chip>}
                </div>

                <p className="mt-4 flex items-baseline gap-2">
                  <span className="stat-figure text-4xl">
                    {formatPrice(plan.priceMinor)}
                  </span>
                  <span className="text-sm text-muted">
                    {plan.priceMinor === 0 ? "always" : "per month"}
                  </span>
                </p>

                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {plan.blurb}
                </p>

                {plan.tier !== "free" && (
                  <p className="label-caps mt-6 text-[11px] text-subtle">
                    Everything in{" "}
                    {plan.tier === "basic" ? "Free" : "Basic"}, plus
                  </p>
                )}

                <ul
                  className={cn(
                    "flex-1 space-y-2.5",
                    plan.tier === "free" ? "mt-6" : "mt-3",
                  )}
                >
                  {additions.map((feature) => (
                    <li key={feature.key} className="flex gap-2.5 text-sm">
                      <Check
                        className={cn(
                          "mt-0.5 size-4 shrink-0",
                          emphasised ? "text-accent" : "text-foreground",
                        )}
                        aria-hidden
                      />
                      <span>
                        {feature.label}
                        {feature.audience !== "all" && (
                          <span className="ml-1.5 text-[11px] uppercase tracking-wide text-subtle">
                            {feature.audience}
                          </span>
                        )}
                        {feature.detail && (
                          <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">
                            {feature.detail}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                {CTA[plan.tier] ? (
                  <Button
                    asChild
                    variant={emphasised ? "primary" : "secondary"}
                    block
                    className="mt-7"
                  >
                    <Link href={CTA[plan.tier]!.href}>
                      {CTA[plan.tier]!.label}
                    </Link>
                  </Button>
                ) : (
                  <div className="mt-7 rounded-input border border-dashed border-border px-4 py-2.5 text-center">
                    <p className="label-caps text-[11px] text-accent">
                      Coming soon
                    </p>
                    <p className="mt-1 text-[12px] text-muted">
                      Payments are not connected yet
                    </p>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <section className="mt-4 rounded-card border border-border bg-surface p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">{PROFILE_BOOST.name}</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                {PROFILE_BOOST.blurb}
              </p>
            </div>
            <p className="flex items-baseline gap-2">
              <span className="stat-figure text-3xl">
                {formatPrice(PROFILE_BOOST.priceMinor)}
              </span>
              <span className="text-sm text-muted">one off</span>
            </p>
          </div>
          <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-subtle">
            A boost changes the order players appear in, never the filters. A
            scout searching for a 16-year-old left winger in Pune will not be
            shown a 21-year-old goalkeeper in Kochi because somebody paid.
          </p>
        </section>

        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted">
          Interest summaries for players under 18 are aggregated — a young player
          sees that clubs are looking, not the identity of an individual adult
          who has not yet made contact. Verification is reviewed at no cost on
          every plan, and is required of any adult who wants to contact a minor
          on {BRAND.name} regardless of what they pay.
        </p>
      </main>
    </>
  );
}
