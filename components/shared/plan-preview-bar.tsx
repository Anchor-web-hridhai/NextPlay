import Link from "next/link";
import { Eye } from "lucide-react";

import { PLANS, planName, type Tier } from "@/lib/pricing";

/**
 * Shown whenever a page is rendering as a plan the account does not have.
 *
 * The bar is not decoration. Without it somebody lands on an unlocked screen,
 * assumes they are subscribed, and is confused when the next page is locked —
 * so it says plainly that this is a preview and offers the way back out.
 */
export function PlanPreviewBar({
  tier,
  path,
}: {
  tier: Tier;
  path: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
      <Eye className="size-4 shrink-0 text-accent" aria-hidden />
      <span>
        Previewing <strong className="font-semibold">{planName(tier)}</strong>.
        Nothing is unlocked on your account — this is what the plan looks like.
      </span>

      <span className="ml-auto flex flex-wrap items-center gap-2">
        {PLANS.filter((plan) => plan.tier !== tier).map((plan) => (
          <Link
            key={plan.tier}
            href={`${path}?preview=${plan.tier}`}
            className="rounded-pill border border-border px-3 py-1 text-[12px] text-muted transition-colors duration-[160ms] hover:text-foreground"
          >
            {plan.name}
          </Link>
        ))}
        <Link
          href={path}
          className="rounded-pill border border-border px-3 py-1 text-[12px] text-muted transition-colors duration-[160ms] hover:text-foreground"
        >
          Exit preview
        </Link>
      </span>
    </div>
  );
}
