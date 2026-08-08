/**
 * Typed schema for the Supabase client.
 *
 * Hand-authored to match `supabase/migrations/`. Once a project is linked, this
 * file becomes generated output — regenerate with:
 *
 *   npx supabase gen types typescript --local > types/database.ts
 *
 * `Tbl<Row, Optional>` derives Insert/Update from Row so each table is declared
 * once: `Optional` lists the columns that have a default or are nullable, i.e.
 * the ones you may omit when inserting.
 */

type Tbl<Row, Optional extends keyof Row = never> = {
  Row: Row;
  Insert: Omit<Row, Optional> & Partial<Pick<Row, Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type UserRoleEnum = "player" | "scout" | "organization";
export type StatSourceEnum = "self_reported" | "verified";
export type VerificationTypeEnum =
  | "identity"
  | "scout"
  | "organization"
  | "achievement"
  | "stat";
export type VerificationStatusEnum = "pending" | "approved" | "rejected";
export type OpportunityTypeEnum = "trial" | "tournament" | "camp" | "program";
export type ApplicationStatusEnum =
  | "submitted"
  | "reviewed"
  | "accepted"
  | "rejected"
  | "withdrawn";
export type ShortlistStatusEnum =
  | "watching"
  | "interested"
  | "contacted"
  | "trial"
  | "archived";
export type PostTypeEnum =
  | "highlight"
  | "image"
  | "achievement"
  | "match_result"
  | "training";
export type ReportStatusEnum = "open" | "reviewing" | "resolved" | "dismissed";

type ProfileRow = {
  id: string;
  role: UserRoleEnum;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  date_of_birth: string | null;
  is_public: boolean;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
};

type SportRow = {
  id: string;
  slug: string;
  name: string;
  is_active: boolean;
};

type PositionRow = {
  id: string;
  sport_id: string;
  slug: string;
  name: string;
  sort_order: number;
};

type StatDefinitionRow = {
  id: string;
  sport_id: string;
  key: string;
  label: string;
  format: "integer" | "decimal" | "percentage" | "duration";
  sort_order: number;
};

type PlayerProfileRow = {
  profile_id: string;
  sport_id: string;
  primary_position_id: string | null;
  secondary_position_id: string | null;
  level: string | null;
  preferred_foot: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  summary: string | null;
  goals: string[];
  idol: string | null;
  guardian_consent_id: string | null;
  updated_at: string;
};

type PlayerStatRow = {
  id: string;
  player_id: string;
  stat_definition_id: string;
  value: number;
  season: string | null;
  source: StatSourceEnum;
  created_at: string;
  updated_at: string;
};

type TeamRow = {
  id: string;
  name: string;
  sport_id: string;
  city: string | null;
  organization_id: string | null;
  created_at: string;
};

type PlayerTeamHistoryRow = {
  id: string;
  player_id: string;
  team_id: string;
  role: string | null;
  started_on: string | null;
  ended_on: string | null;
  created_at: string;
};

type AchievementRow = {
  id: string;
  player_id: string;
  kind: string;
  title: string;
  event_name: string | null;
  achieved_on: string | null;
  description: string | null;
  evidence_url: string | null;
  source: StatSourceEnum;
  created_at: string;
};

type ScoutProfileRow = {
  profile_id: string;
  organization_name: string | null;
  role_title: string | null;
  years_experience: number | null;
  sports: string[];
  updated_at: string;
};

type OrganizationProfileRow = {
  profile_id: string;
  org_type: string | null;
  logo_url: string | null;
  sports: string[];
  age_groups: string[];
  facilities: string[];
  contact_email: string | null;
  updated_at: string;
};

type PostRow = {
  id: string;
  author_id: string;
  type: PostTypeEnum;
  caption: string | null;
  event_name: string | null;
  opponent: string | null;
  match_type: string | null;
  position_played: string | null;
  played_on: string | null;
  created_at: string;
};

type PostMediaRow = {
  id: string;
  post_id: string;
  media_type: "video" | "image";
  storage_path: string;
  thumbnail_path: string | null;
  duration_seconds: number | null;
  sort_order: number;
};

type PostLikeRow = { post_id: string; profile_id: string; created_at: string };

type CommentRow = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

type FollowRow = {
  follower_id: string;
  followee_id: string;
  created_at: string;
};

type OpportunityRow = {
  id: string;
  organizer_id: string;
  type: OpportunityTypeEnum;
  sport_id: string;
  title: string;
  slug: string;
  description: string | null;
  requirements: string | null;
  hero_image_url: string | null;
  city: string | null;
  region: string | null;
  lat: number | null;
  lng: number | null;
  starts_on: string | null;
  registration_deadline: string | null;
  age_min: number | null;
  age_max: number | null;
  positions: string[];
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

type OpportunityApplicationRow = {
  id: string;
  opportunity_id: string;
  player_id: string;
  status: ApplicationStatusEnum;
  note: string | null;
  created_at: string;
  updated_at: string;
};

type SavedOpportunityRow = {
  profile_id: string;
  opportunity_id: string;
  created_at: string;
};

type ShortlistRow = {
  id: string;
  owner_id: string;
  name: string;
  created_at: string;
};

type ShortlistPlayerRow = {
  shortlist_id: string;
  player_id: string;
  status: ShortlistStatusEnum;
  notes: string | null;
  added_at: string;
};

type ConversationRow = { id: string; created_by: string; created_at: string };

type ConversationMemberRow = {
  conversation_id: string;
  profile_id: string;
  joined_at: string;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

type VerificationRow = {
  id: string;
  subject_profile_id: string;
  type: VerificationTypeEnum;
  status: VerificationStatusEnum;
  evidence_url: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

type GuardianConsentRow = {
  id: string;
  player_id: string;
  guardian_name: string | null;
  guardian_email: string;
  consented_at: string | null;
  created_at: string;
};

type ReportRow = {
  id: string;
  reporter_id: string;
  subject_type: "profile" | "post" | "message" | "opportunity";
  subject_id: string;
  reason: string;
  status: ReportStatusEnum;
  created_at: string;
};

type BlockRow = {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
};

type NotificationRow = {
  id: string;
  recipient_id: string;
  kind: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

type AiConversationRow = {
  id: string;
  profile_id: string;
  title: string | null;
  created_at: string;
};

type AiMessageRow = {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

/**
 * The public projection of a player. No `date_of_birth`, no `lat`/`lng`, no
 * `weight_kg` — age is precomputed and location stops at region.
 */
type PublicPlayerRow = {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  age: number | null;
  is_minor: boolean;
  sport_id: string;
  primary_position_id: string | null;
  secondary_position_id: string | null;
  level: string | null;
  preferred_foot: string | null;
  height_cm: number | null;
  summary: string | null;
  idol: string | null;
  is_verified: boolean;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Tbl<
        ProfileRow,
        | "avatar_url"
        | "bio"
        | "city"
        | "region"
        | "country"
        | "lat"
        | "lng"
        | "date_of_birth"
        | "is_public"
        | "onboarding_completed_at"
        | "created_at"
        | "updated_at"
      >;
      sports: Tbl<SportRow, "id" | "is_active">;
      positions: Tbl<PositionRow, "id" | "sort_order">;
      stat_definitions: Tbl<StatDefinitionRow, "id" | "format" | "sort_order">;
      player_profiles: Tbl<
        PlayerProfileRow,
        | "primary_position_id"
        | "secondary_position_id"
        | "level"
        | "preferred_foot"
        | "height_cm"
        | "weight_kg"
        | "summary"
        | "goals"
        | "idol"
        | "guardian_consent_id"
        | "updated_at"
      >;
      player_stats: Tbl<
        PlayerStatRow,
        "id" | "season" | "source" | "created_at" | "updated_at"
      >;
      teams: Tbl<TeamRow, "id" | "city" | "organization_id" | "created_at">;
      player_team_history: Tbl<
        PlayerTeamHistoryRow,
        "id" | "role" | "started_on" | "ended_on" | "created_at"
      >;
      achievements: Tbl<
        AchievementRow,
        | "id"
        | "event_name"
        | "achieved_on"
        | "description"
        | "evidence_url"
        | "source"
        | "created_at"
      >;
      scout_profiles: Tbl<
        ScoutProfileRow,
        | "organization_name"
        | "role_title"
        | "years_experience"
        | "sports"
        | "updated_at"
      >;
      organization_profiles: Tbl<
        OrganizationProfileRow,
        | "org_type"
        | "logo_url"
        | "sports"
        | "age_groups"
        | "facilities"
        | "contact_email"
        | "updated_at"
      >;
      posts: Tbl<
        PostRow,
        | "id"
        | "caption"
        | "event_name"
        | "opponent"
        | "match_type"
        | "position_played"
        | "played_on"
        | "created_at"
      >;
      post_media: Tbl<
        PostMediaRow,
        "id" | "thumbnail_path" | "duration_seconds" | "sort_order"
      >;
      post_likes: Tbl<PostLikeRow, "created_at">;
      comments: Tbl<CommentRow, "id" | "created_at">;
      follows: Tbl<FollowRow, "created_at">;
      opportunities: Tbl<
        OpportunityRow,
        | "id"
        | "description"
        | "requirements"
        | "hero_image_url"
        | "city"
        | "region"
        | "lat"
        | "lng"
        | "starts_on"
        | "registration_deadline"
        | "age_min"
        | "age_max"
        | "positions"
        | "is_published"
        | "created_at"
        | "updated_at"
      >;
      opportunity_applications: Tbl<
        OpportunityApplicationRow,
        "id" | "status" | "note" | "created_at" | "updated_at"
      >;
      saved_opportunities: Tbl<SavedOpportunityRow, "created_at">;
      shortlists: Tbl<ShortlistRow, "id" | "created_at">;
      shortlist_players: Tbl<
        ShortlistPlayerRow,
        "status" | "notes" | "added_at"
      >;
      conversations: Tbl<ConversationRow, "id" | "created_at">;
      conversation_members: Tbl<ConversationMemberRow, "joined_at">;
      messages: Tbl<MessageRow, "id" | "created_at">;
      verifications: Tbl<
        VerificationRow,
        | "id"
        | "status"
        | "evidence_url"
        | "reviewed_by"
        | "reviewed_at"
        | "created_at"
      >;
      guardian_consents: Tbl<
        GuardianConsentRow,
        "id" | "guardian_name" | "consented_at" | "created_at"
      >;
      reports: Tbl<ReportRow, "id" | "status" | "created_at">;
      blocks: Tbl<BlockRow, "created_at">;
      notifications: Tbl<
        NotificationRow,
        "id" | "payload" | "read_at" | "created_at"
      >;
      ai_conversations: Tbl<AiConversationRow, "id" | "title" | "created_at">;
      ai_messages: Tbl<AiMessageRow, "id" | "created_at">;
    };
    Views: {
      public_players: { Row: PublicPlayerRow; Relationships: [] };
    };
    Functions: {
      can_message: {
        Args: { sender: string; recipient: string };
        Returns: boolean;
      };
      is_conversation_member: {
        Args: { p_conversation: string; p_profile: string };
        Returns: boolean;
      };
      has_approved_verification: {
        Args: { p_profile: string; p_types: VerificationTypeEnum[] };
        Returns: boolean;
      };
      is_minor: { Args: { p_profile: string }; Returns: boolean };
      is_blocked: { Args: { a: string; b: string }; Returns: boolean };
      handle_available: { Args: { candidate: string }; Returns: boolean };
      unread_message_count: { Args: Record<string, never>; Returns: number };
      mark_conversation_read: {
        Args: { p_conversation: string };
        Returns: undefined;
      };
    };
    Enums: {
      user_role: UserRoleEnum;
      stat_source: StatSourceEnum;
      verification_type: VerificationTypeEnum;
      verification_status: VerificationStatusEnum;
      opportunity_type: OpportunityTypeEnum;
      application_status: ApplicationStatusEnum;
      shortlist_status: ShortlistStatusEnum;
      post_type: PostTypeEnum;
      report_status: ReportStatusEnum;
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type Inserts<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type Updates<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
export type Views<T extends keyof Database["public"]["Views"]> =
  Database["public"]["Views"][T]["Row"];

export type Profile = Tables<"profiles">;
export type PublicPlayer = Views<"public_players">;
