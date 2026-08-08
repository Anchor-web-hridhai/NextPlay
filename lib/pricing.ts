import type { UserRole } from "@/types/domain";

/**
 * Plans and what sits behind each one.
 *
 * This is the single source of truth for tiering. The pricing page renders from
 * it, and `hasAccess` reads from it, so a feature cannot drift into being shown
 * as free on one screen and gated on another.
 *
 * Nothing here charges anyone yet — see the note on `BILLING_CONNECTED`.
 */

export type Tier = "free" | "basic" | "premium";

/** Ranked cheapest to dearest. A plan includes everything below it. */
export const TIER_ORDER: readonly Tier[] = ["free", "basic", "premium"] as const;

export type Plan = {
  tier: Tier;
  name: string;
  /** Monthly price in paise, so no float ever touches money. */
  priceMinor: number;
  blurb: string;
};

export const PLANS: readonly Plan[] = [
  {
    tier: "free",
    name: "Free",
    priceMinor: 0,
    blurb:
      "Everything you need to exist as a player: a Sports ID, a feed, and every way to be found.",
  },
  {
    tier: "basic",
    name: "Basic",
    priceMinor: 9900,
    blurb:
      "For players training with intent, and scouts who need to filter rather than browse.",
  },
  {
    tier: "premium",
    name: "Premium",
    priceMinor: 12900,
    blurb:
      "Coaching, recovery and the direct line to scouts. For the ones going for it.",
  },
] as const;

export type Feature = {
  key: string;
  label: string;
  /** Who the feature is for. */
  audience: UserRole | "all";
  tier: Tier;
  /** Shown under the label on the pricing table. */
  detail?: string;
};

/**
 * The feature matrix.
 *
 * Ordered as a reader would scan it — the free tier first within each audience,
 * because the point being made is how much does not cost anything.
 */
export const FEATURES: readonly Feature[] = [
  // ---------- Players: free ----------
  {
    key: "sports_id",
    label: "Make your Sports ID",
    audience: "player",
    tier: "free",
    detail: "A shareable profile with stats, highlights and achievements.",
  },
  {
    key: "connect_post",
    label: "Connect and post",
    audience: "player",
    tier: "free",
    detail: "Match results, highlights and training clips on your feed.",
  },
  {
    key: "ai_chatbot",
    label: "AI coach for your questions",
    audience: "player",
    tier: "free",
    detail: "Ask anything about training, trials or where you stand.",
  },
  {
    key: "refine_skill",
    label: "How to refine your skill",
    audience: "player",
    tier: "free",
  },
  {
    key: "idol_quotes",
    label: "Words from the players you look up to",
    audience: "player",
    tier: "free",
    detail: "Tied to the idol on your profile.",
  },
  {
    key: "motivation",
    label: "Coming back stronger",
    audience: "player",
    tier: "free",
    detail: "For the weeks it is not going your way.",
  },
  {
    key: "tutorials",
    label: "Technique tutorials and resources",
    audience: "player",
    tier: "free",
    detail: "The signature skills, broken down.",
  },
  {
    key: "find_academies",
    label: "Find good academies",
    audience: "player",
    tier: "free",
  },
  {
    key: "find_tournaments",
    label: "Find tournaments near you",
    audience: "player",
    tier: "free",
  },
  {
    key: "showcase_places",
    label: "Places to show your talent",
    audience: "player",
    tier: "free",
  },

  // ---------- Players: basic ----------
  {
    key: "tips_tricks",
    label: "Tips and tricks",
    audience: "player",
    tier: "basic",
  },
  {
    key: "target_places",
    label: "Where to target, based on where you are",
    audience: "player",
    tier: "basic",
    detail: "Clubs and trials worth your travel.",
  },
  {
    key: "connect_players",
    label: "Connect with other players",
    audience: "player",
    tier: "basic",
  },

  // ---------- Players: premium ----------
  {
    key: "go_pro",
    label: "How to go pro and reach the top",
    audience: "player",
    tier: "premium",
  },
  {
    key: "impress_scouts",
    label: "How to impress scouts and get noticed",
    audience: "player",
    tier: "premium",
  },
  {
    key: "injury_prevention",
    label: "Preventing and overcoming injuries",
    audience: "player",
    tier: "premium",
  },
  {
    key: "recovery",
    label: "Recovery guidance",
    audience: "player",
    tier: "premium",
  },
  {
    key: "scout_direct",
    label: "Pick professional scouts and connect directly",
    audience: "player",
    tier: "premium",
  },
  {
    key: "ai_clip_feedback",
    label: "AI feedback on the clips you upload",
    audience: "player",
    tier: "premium",
  },

  // ---------- Scouts: free ----------
  {
    key: "find_talent",
    label: "Find talent",
    audience: "scout",
    tier: "free",
    detail: "Search every public Sports ID.",
  },
  {
    key: "recent_winners",
    label: "Recent tournament winners near you",
    audience: "scout",
    tier: "free",
  },

  // ---------- Scouts: basic ----------
  {
    key: "connect_players_scout",
    label: "Connect with players",
    audience: "scout",
    tier: "basic",
    detail: "Contacting under-18s always needs an approved verification.",
  },
  {
    key: "filter_talent",
    label: "Filter talent by age and locality",
    audience: "scout",
    tier: "basic",
  },
] as const;

/** True when `plan` includes something gated at `required`. */
export function hasAccess(plan: Tier, required: Tier): boolean {
  return TIER_ORDER.indexOf(plan) >= TIER_ORDER.indexOf(required);
}

export function featuresFor(
  audience: UserRole | "all",
  tier: Tier,
): readonly Feature[] {
  return FEATURES.filter(
    (feature) =>
      (feature.audience === audience || feature.audience === "all") &&
      feature.tier === tier,
  );
}

/** ₹99, not ₹99.00 — whole rupees read better and every price here is whole. */
export function formatPrice(priceMinor: number): string {
  if (priceMinor === 0) return "Free";
  const rupees = priceMinor / 100;
  return `₹${Number.isInteger(rupees) ? rupees : rupees.toFixed(2)}`;
}

/**
 * No payment provider is wired up.
 *
 * The pricing page says so rather than showing a checkout that cannot complete,
 * and every plan resolves to `free` until this is true.
 */
export const BILLING_CONNECTED = false;

/**
 * What a signed-in account is currently entitled to.
 *
 * With no billing attached everybody is on Free. The optional `preview`
 * argument lets a page render as though a plan were active — it comes from a
 * `?preview=` query string and exists so the paid tiers can be seen before
 * there is anything to buy.
 *
 * This is deliberately a display-only concession. It is read by pages deciding
 * what to *show*, never by anything that writes, and there is no server-side
 * entitlement behind it — so a guessed query string reveals marketing copy, not
 * somebody else's data. Once a payment provider is attached this reads the real
 * entitlement and `preview` should be dropped.
 */
export function currentTier(preview?: string | null): Tier {
  if (preview && isTier(preview)) return preview;
  return "free";
}

export function isTier(value: string): value is Tier {
  return (TIER_ORDER as readonly string[]).includes(value);
}

/** Label for the banner shown while a preview is active. */
export function planName(tier: Tier): string {
  return PLANS.find((plan) => plan.tier === tier)?.name ?? "Free";
}

/** Profile boost — sold separately from the plans. */
export const PROFILE_BOOST = {
  name: "Profile boost",
  priceMinor: 4900,
  blurb:
    "Push your Sports ID to the top of scout search in your city for seven days.",
} as const;
