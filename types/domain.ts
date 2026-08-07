/**
 * Domain vocabulary shared by server actions, components, and forms.
 *
 * These mirror the Postgres enums in `supabase/migrations/0001_init.sql`. They
 * are declared as const arrays first so the same list can drive both the type
 * and runtime validation (role radio groups, zod enums) without duplication.
 */

export const USER_ROLES = ["player", "scout", "organization"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const STAT_SOURCES = ["self_reported", "verified"] as const;
export type StatSource = (typeof STAT_SOURCES)[number];

export const VERIFICATION_TYPES = [
  "identity",
  "scout",
  "organization",
  "achievement",
  "stat",
] as const;
export type VerificationType = (typeof VERIFICATION_TYPES)[number];

export const VERIFICATION_STATUSES = ["pending", "approved", "rejected"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const OPPORTUNITY_TYPES = ["trial", "tournament", "camp", "program"] as const;
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];

export const APPLICATION_STATUSES = [
  "submitted",
  "reviewed",
  "accepted",
  "rejected",
  "withdrawn",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const SHORTLIST_STATUSES = [
  "watching",
  "interested",
  "contacted",
  "trial",
  "archived",
] as const;
export type ShortlistStatus = (typeof SHORTLIST_STATUSES)[number];

export const POST_TYPES = [
  "highlight",
  "image",
  "achievement",
  "match_result",
  "training",
] as const;
export type PostType = (typeof POST_TYPES)[number];

export const REPORT_STATUSES = ["open", "reviewing", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const PLAYER_LEVELS = [
  "school",
  "grassroots",
  "academy",
  "club",
  "district",
  "state",
  "national",
] as const;
export type PlayerLevel = (typeof PLAYER_LEVELS)[number];

export const PREFERRED_FEET = ["left", "right", "both"] as const;
export type PreferredFoot = (typeof PREFERRED_FEET)[number];

/** Human-facing copy for each role — used on signup and throughout the shell. */
export const ROLE_COPY: Record<
  UserRole,
  { label: string; blurb: string; verb: string }
> = {
  player: {
    label: "Player",
    blurb: "Build a Sports ID, post highlights, and apply to trials.",
    verb: "I play",
  },
  scout: {
    label: "Scout",
    blurb: "Search verified players, build shortlists, keep private notes.",
    verb: "I scout",
  },
  organization: {
    label: "Academy or club",
    blurb: "Post trials and programmes, and manage applications.",
    verb: "I run a club",
  },
};

/**
 * Scouts and organizations must clear verification before they can contact a
 * minor. The database enforces this in `can_message()`; this list exists so the
 * UI can explain the rule using the same source of truth.
 */
export const CONTACT_GATED_VERIFICATIONS: VerificationType[] = [
  "scout",
  "organization",
];

/** Copy for the source tag rendered beside every stat and achievement. */
export const SOURCE_LABEL: Record<StatSource, string> = {
  self_reported: "Self-reported",
  verified: "Verified",
};
