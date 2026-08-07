/**
 * Brand is data, not markup.
 *
 * Renaming the product, swapping the logo, or changing the price is a change to
 * this file only — nothing in `components/` or `app/` hard-codes any of it.
 */

export const BRAND = {
  name: "NextPlay",
  tagline: "Your game. Your profile. Your next opportunity.",
  description:
    "A verified sports profile for grassroots athletes, and a way for scouts, academies and clubs to find them.",
  /**
   * The mark is drawn in `components/shared/logo.tsx` rather than shipped as an
   * asset, so it inherits `currentColor` and works on both the off-white ground
   * and the charcoal surfaces without a second file.
   */
  support: {
    email: "safety@nextplay.example",
  },
} as const;

/**
 * Never render a price literal in a component — read it from here so the
 * currency and interval travel with the amount.
 */
export const PRICING = {
  premium: { amount: 199, currency: "INR", interval: "month" },
} as const;

export function formatPrice(price: {
  amount: number;
  currency: string;
}): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: price.currency,
    maximumFractionDigits: 0,
  }).format(price.amount);
}
