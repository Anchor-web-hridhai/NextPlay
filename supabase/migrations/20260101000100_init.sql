-- =============================================================================
-- NextPlay — initial schema
--
-- Two ideas carry the whole design:
--   1. Stats are rows, not columns. `stat_definitions` maps (sport, key) to a
--      label, and `player_stats` stores values against those keys. Adding
--      cricket is an INSERT, not a migration.
--   2. Verification is a record, not a boolean. `verifications` holds type,
--      status, reviewer, and evidence; a profile's badge is *derived* from an
--      approved record, which makes it auditable and makes "users cannot edit
--      verification after approval" enforceable in RLS rather than in the UI.
-- =============================================================================

-- =========== ENUMS ===========
create type user_role as enum ('player', 'scout', 'organization');
create type stat_source as enum ('self_reported', 'verified');
create type verification_type as enum ('identity', 'scout', 'organization', 'achievement', 'stat');
create type verification_status as enum ('pending', 'approved', 'rejected');
create type opportunity_type as enum ('trial', 'tournament', 'camp', 'program');
create type application_status as enum ('submitted', 'reviewed', 'accepted', 'rejected', 'withdrawn');
create type shortlist_status as enum ('watching', 'interested', 'contacted', 'trial', 'archived');
create type post_type as enum ('highlight', 'image', 'achievement', 'match_result', 'training');
create type report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');

-- =========== SHARED TRIGGER ===========
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =========== IDENTITY ===========
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null,
  handle text unique not null check (handle ~ '^[a-z0-9_]{3,30}$'),
  display_name text not null,
  avatar_url text,
  bio text,
  city text,                          -- public location = city/region only
  region text,
  country text default 'IN',
  lat double precision,               -- never exposed by public policies
  lng double precision,
  date_of_birth date,                 -- never selected publicly; age derived server-side
  is_public boolean not null default true,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on profiles
  for each row execute function public.set_updated_at();

-- Signup happens before the user is confirmed (and therefore before they can
-- insert anything themselves), so the profile row is created from auth metadata
-- by a trigger. Role and display name are collected on the signup form and
-- passed through `options.data`; the handle is derived and de-duplicated here.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role user_role;
  v_name text;
  v_base text;
  v_handle text;
  v_suffix int := 0;
begin
  v_role := coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'player')::user_role;
  v_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    split_part(coalesce(new.email, 'athlete'), '@', 1)
  );

  v_base := regexp_replace(lower(v_name), '[^a-z0-9_]', '', 'g');
  if length(v_base) < 3 then
    v_base := 'athlete' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  v_base := left(v_base, 24);

  v_handle := v_base;
  while exists (select 1 from profiles where handle = v_handle) loop
    v_suffix := v_suffix + 1;
    v_handle := v_base || v_suffix::text;
  end loop;

  insert into profiles (id, role, handle, display_name)
  values (new.id, v_role, v_handle, v_name);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========== SPORT REGISTRY (multi-sport core) ===========
create table sports (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,          -- 'football', 'cricket', ...
  name text not null,
  is_active boolean not null default true
);

create table positions (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid not null references sports(id) on delete cascade,
  slug text not null,
  name text not null,                 -- 'Left Winger'
  sort_order int not null default 0,
  unique (sport_id, slug)
);

create table stat_definitions (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid not null references sports(id) on delete cascade,
  key text not null,                  -- 'goals', 'assists', 'clean_sheets'
  label text not null,
  format text not null default 'integer' check (format in ('integer', 'decimal', 'percentage', 'duration')),
  sort_order int not null default 0,
  unique (sport_id, key)
);

-- =========== PLAYER ===========
create table player_profiles (
  profile_id uuid primary key references profiles(id) on delete cascade,
  sport_id uuid not null references sports(id),
  primary_position_id uuid references positions(id),
  secondary_position_id uuid references positions(id),
  level text check (level in ('school','grassroots','academy','club','district','state','national')),
  preferred_foot text check (preferred_foot in ('left','right','both')),
  height_cm int check (height_cm between 100 and 250),
  weight_kg int check (weight_kg between 25 and 150),
  summary text,                       -- "Fast attacking winger focused on..."
  goals text[] not null default '{}', -- onboarding goals
  guardian_consent_id uuid,           -- FK added below, after guardian_consents
  updated_at timestamptz not null default now()
);

create trigger player_profiles_set_updated_at
  before update on player_profiles
  for each row execute function public.set_updated_at();

create table player_stats (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references player_profiles(profile_id) on delete cascade,
  stat_definition_id uuid not null references stat_definitions(id),
  value numeric not null,
  season text,                        -- '2025-26', nullable = career
  source stat_source not null default 'self_reported',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (player_id, stat_definition_id, season)
);

create trigger player_stats_set_updated_at
  before update on player_stats
  for each row execute function public.set_updated_at();

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sport_id uuid not null references sports(id),
  city text,
  organization_id uuid,               -- FK added below, after organization_profiles
  created_at timestamptz not null default now()
);

create table player_team_history (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references player_profiles(profile_id) on delete cascade,
  team_id uuid not null references teams(id),
  role text,                          -- position/role at that team
  started_on date,
  ended_on date,                      -- null = current
  created_at timestamptz not null default now(),
  check (ended_on is null or started_on is null or ended_on >= started_on)
);

create table achievements (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references player_profiles(profile_id) on delete cascade,
  kind text not null,                 -- 'tournament_winner', 'potm', 'state_rep', ...
  title text not null,
  event_name text,
  achieved_on date,
  description text,
  evidence_url text,
  source stat_source not null default 'self_reported',
  created_at timestamptz not null default now()
);

-- =========== SCOUT & ORGANIZATION ===========
create table scout_profiles (
  profile_id uuid primary key references profiles(id) on delete cascade,
  organization_name text,
  role_title text,
  years_experience int check (years_experience between 0 and 70),
  sports uuid[] not null default '{}',
  updated_at timestamptz not null default now()
);

create trigger scout_profiles_set_updated_at
  before update on scout_profiles
  for each row execute function public.set_updated_at();

create table organization_profiles (
  profile_id uuid primary key references profiles(id) on delete cascade,
  org_type text check (org_type in ('academy','club')),
  logo_url text,
  sports uuid[] not null default '{}',
  age_groups text[] not null default '{}',
  facilities text[] not null default '{}',
  contact_email text,                 -- exposed only on verified orgs
  updated_at timestamptz not null default now()
);

create trigger organization_profiles_set_updated_at
  before update on organization_profiles
  for each row execute function public.set_updated_at();

alter table teams
  add constraint teams_organization_id_fkey
  foreign key (organization_id) references organization_profiles(profile_id) on delete set null;

-- =========== CONTENT ===========
create table posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  type post_type not null,
  caption text,
  event_name text,
  opponent text,
  match_type text,
  position_played text,
  played_on date,
  created_at timestamptz not null default now()
);

create table post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  media_type text not null check (media_type in ('video','image')),
  storage_path text not null,
  thumbnail_path text,
  duration_seconds int,
  sort_order int not null default 0
);

create table post_likes (
  post_id uuid references posts(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create table comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null check (length(btrim(body)) > 0),
  created_at timestamptz not null default now()
);

create table follows (
  follower_id uuid references profiles(id) on delete cascade,
  followee_id uuid references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

-- =========== OPPORTUNITIES ===========
create table opportunities (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references profiles(id) on delete cascade,
  type opportunity_type not null,
  sport_id uuid not null references sports(id),
  title text not null,
  slug text unique not null,
  description text,
  requirements text,
  hero_image_url text,
  city text,
  region text,
  lat double precision,
  lng double precision,
  starts_on date,
  registration_deadline date,
  age_min int,
  age_max int,
  positions uuid[] not null default '{}',   -- empty = open to all positions
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (age_min is null or age_max is null or age_max >= age_min)
);

create trigger opportunities_set_updated_at
  before update on opportunities
  for each row execute function public.set_updated_at();

create table opportunity_applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  player_id uuid not null references player_profiles(profile_id) on delete cascade,
  status application_status not null default 'submitted',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (opportunity_id, player_id)
);

create trigger opportunity_applications_set_updated_at
  before update on opportunity_applications
  for each row execute function public.set_updated_at();

create table saved_opportunities (
  profile_id uuid references profiles(id) on delete cascade,
  opportunity_id uuid references opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, opportunity_id)
);

-- =========== SCOUTING ===========
create table shortlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  name text not null,                 -- 'U16 Hyderabad Prospects'
  created_at timestamptz not null default now()
);

create table shortlist_players (
  shortlist_id uuid references shortlists(id) on delete cascade,
  player_id uuid references player_profiles(profile_id) on delete cascade,
  status shortlist_status not null default 'watching',
  notes text,                         -- private — RLS: owner only
  added_at timestamptz not null default now(),
  primary key (shortlist_id, player_id)
);

-- =========== MESSAGING ===========
create table conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table conversation_members (
  conversation_id uuid references conversations(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, profile_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null check (length(btrim(body)) > 0),
  created_at timestamptz not null default now()
);

-- =========== TRUST & SAFETY ===========
create table verifications (
  id uuid primary key default gen_random_uuid(),
  subject_profile_id uuid not null references profiles(id) on delete cascade,
  type verification_type not null,
  status verification_status not null default 'pending',
  evidence_url text,
  reviewed_by uuid references profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- One live request per (subject, type); rejected ones can be re-submitted.
create unique index uniq_active_verification
  on verifications (subject_profile_id, type)
  where status in ('pending', 'approved');

create table guardian_consents (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references player_profiles(profile_id) on delete cascade,
  guardian_name text not null,
  guardian_email text not null,
  consented_at timestamptz,
  created_at timestamptz not null default now()
);

alter table player_profiles
  add constraint player_profiles_guardian_consent_id_fkey
  foreign key (guardian_consent_id) references guardian_consents(id) on delete set null;

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id) on delete cascade,
  subject_type text not null check (subject_type in ('profile','post','message','opportunity')),
  subject_id uuid not null,
  reason text not null,
  status report_status not null default 'open',
  created_at timestamptz not null default now()
);

create table blocks (
  blocker_id uuid references profiles(id) on delete cascade,
  blocked_id uuid references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id) on delete cascade,
  kind text not null,                  -- 'profile_saved', 'new_trial', 'comment', ...
  payload jsonb not null default '{}', -- anonymized when privacy requires
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table ai_conversations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  title text,
  created_at timestamptz not null default now()
);

create table ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- =========== INDEXES ===========
create index idx_profiles_city_role on profiles(city, role) where is_public;
create index idx_player_sport_pos on player_profiles(sport_id, primary_position_id);
create index idx_posts_author_created on posts(author_id, created_at desc);
create index idx_comments_post on comments(post_id, created_at);
create index idx_opps_discovery on opportunities(sport_id, type, city, starts_on) where is_published;
create index idx_apps_opportunity on opportunity_applications(opportunity_id, status);
create index idx_apps_player on opportunity_applications(player_id);
create index idx_messages_convo on messages(conversation_id, created_at desc);
create index idx_conversation_members_profile on conversation_members(profile_id);
create index idx_notifications_inbox on notifications(recipient_id, created_at desc) where read_at is null;
create index idx_stats_player on player_stats(player_id);
create index idx_verifications_subject on verifications(subject_profile_id, type, status);
create index idx_shortlist_players_player on shortlist_players(player_id);
create index idx_ai_messages_conversation on ai_messages(conversation_id, created_at);
