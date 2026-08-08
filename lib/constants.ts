import type { UserRole } from "@/types/domain";

/**
 * Icon names are strings rather than component references so this module stays
 * importable from server components. The nav components map the string to a
 * lucide icon at render time.
 */
export type NavIcon =
  | "home"
  | "search"
  | "target"
  | "sparkles"
  | "message"
  | "clipboard"
  | "dumbbell"
  | "heart"
  | "trophy";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
  /** Shown in the mobile bottom bar (max five, so some desktop items are cut). */
  primary: boolean;
};

const PLAYER_NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: "home", primary: true },
  { href: "/discover", label: "Discover", icon: "search", primary: true },
  { href: "/opportunities", label: "Opportunities", icon: "target", primary: true },
  { href: "/train", label: "Train", icon: "dumbbell", primary: true },
  { href: "/go-pro", label: "Go Pro", icon: "trophy", primary: true },
  { href: "/coach", label: "Coach", icon: "sparkles", primary: false },
  { href: "/recovery", label: "Recovery", icon: "heart", primary: false },
];

const SCOUT_NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: "home", primary: true },
  { href: "/discover", label: "Discover", icon: "search", primary: true },
  { href: "/scouting", label: "Shortlists", icon: "clipboard", primary: true },
  { href: "/opportunities", label: "Opportunities", icon: "target", primary: true },
];

const ORGANIZATION_NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: "home", primary: true },
  { href: "/discover", label: "Discover", icon: "search", primary: true },
  { href: "/opportunities", label: "Opportunities", icon: "target", primary: true },
  { href: "/scouting", label: "Shortlists", icon: "clipboard", primary: true },
];

export const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  player: PLAYER_NAV,
  scout: SCOUT_NAV,
  organization: ORGANIZATION_NAV,
};

/**
 * Destinations that actually exist.
 *
 * The navigation shows the full shape of the product from the start, but an
 * item whose route has not been built yet renders inert rather than linking to
 * a 404. Add the path here in the phase that ships the page — that single edit
 * turns the nav item live everywhere it appears.
 */
export const READY_ROUTES: readonly string[] = [
  "/home",
  "/discover",
  "/opportunities",
  "/train",
  "/recovery",
  "/go-pro",
  "/coach",
  "/messages",
  "/scouting",
  "/notifications",
  "/settings",
  "/premium",
  "/onboarding",
];

export function isRouteReady(href: string): boolean {
  return READY_ROUTES.includes(href);
}

/** Routes that require a session. Enforced in middleware, mirrored by RLS. */
export const PROTECTED_PREFIXES = [
  "/home",
  "/discover",
  "/opportunities",
  "/train",
  "/recovery",
  "/go-pro",
  "/coach",
  "/messages",
  "/scouting",
  "/settings",
  "/premium",
  "/onboarding",
] as const;

/** Routes a signed-in user should be bounced away from. */
export const AUTH_ROUTES = ["/login", "/signup", "/forgot-password"] as const;

export const DEFAULT_SIGNED_IN_ROUTE = "/home";

export const MARKETING_LINKS = [
  { href: "/safety", label: "Safety" },
  { href: "/pricing", label: "Pricing" },
] as const;
