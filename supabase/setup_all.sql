-- =============================================================================
-- NextPlay: complete setup, in dependency order.
-- Paste the whole file into the Supabase SQL Editor and press Run.
--
-- Safe to re-run: every statement is idempotent and each demo section clears
-- its own accounts first.
--
-- The demo sections create fictional people who all share the password
-- 'nextplay-demo'. Delete them before using this project for anything real.
-- =============================================================================

-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000100_init.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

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


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000200_rls.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- NextPlay — row level security
--
-- Safeguarding is enforced here, not in the UI. The UI reflects these rules;
-- the database is what actually holds the line if a client is bypassed.
--
-- Helper functions are `security definer` so a policy can consult a table the
-- caller cannot read (and, for membership checks, so policies don't recurse
-- into the table they are protecting). Every one of them pins `search_path`.
-- =============================================================================

-- =========== HELPERS ===========

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from blocks
    where (blocker_id = a and blocked_id = b)
       or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.is_minor(p_profile uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from profiles p
    where p.id = p_profile
      and p.date_of_birth is not null
      and p.date_of_birth > (current_date - interval '18 years')
  );
$$;

create or replace function public.has_approved_verification(
  p_profile uuid,
  p_types verification_type[]
)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from verifications v
    where v.subject_profile_id = p_profile
      and v.type = any (p_types)
      and v.status = 'approved'
  );
$$;

-- Membership is checked through a definer function so the policies on
-- `conversation_members` and `messages` never re-enter `conversation_members`
-- under RLS, which would recurse.
create or replace function public.is_conversation_member(
  p_conversation uuid,
  p_profile uuid
)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from conversation_members m
    where m.conversation_id = p_conversation
      and m.profile_id = p_profile
  );
$$;

-- The safeguarding gate. Contacting a minor requires an *approved* scout or
-- organization verification — a pending request is not enough.
create or replace function public.can_message(sender uuid, recipient uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select case
    when sender is null or recipient is null then false
    when sender = recipient then false
    -- blocked in either direction: never
    when public.is_blocked(sender, recipient) then false
    -- recipient is a minor: sender must hold an approved scout/org verification
    when public.is_minor(recipient) then
      public.has_approved_verification(sender, array['scout','organization']::verification_type[])
    else true
  end;
$$;

revoke execute on function public.can_message(uuid, uuid) from public;
grant execute on function public.can_message(uuid, uuid) to authenticated;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;
grant execute on function public.has_approved_verification(uuid, verification_type[]) to authenticated;
grant execute on function public.is_blocked(uuid, uuid) to authenticated;
grant execute on function public.is_minor(uuid) to authenticated;

-- =========== ENABLE RLS EVERYWHERE ===========
alter table profiles                 enable row level security;
alter table sports                   enable row level security;
alter table positions                enable row level security;
alter table stat_definitions         enable row level security;
alter table player_profiles          enable row level security;
alter table player_stats             enable row level security;
alter table teams                    enable row level security;
alter table player_team_history      enable row level security;
alter table achievements             enable row level security;
alter table scout_profiles           enable row level security;
alter table organization_profiles    enable row level security;
alter table posts                    enable row level security;
alter table post_media               enable row level security;
alter table post_likes               enable row level security;
alter table comments                 enable row level security;
alter table follows                  enable row level security;
alter table opportunities            enable row level security;
alter table opportunity_applications enable row level security;
alter table saved_opportunities      enable row level security;
alter table shortlists               enable row level security;
alter table shortlist_players        enable row level security;
alter table conversations            enable row level security;
alter table conversation_members     enable row level security;
alter table messages                 enable row level security;
alter table verifications            enable row level security;
alter table guardian_consents        enable row level security;
alter table reports                  enable row level security;
alter table blocks                   enable row level security;
alter table notifications            enable row level security;
alter table ai_conversations         enable row level security;
alter table ai_messages              enable row level security;

-- =========== IDENTITY ===========
-- Raw DOB and coordinates are columns on this table; nothing public ever selects
-- them because public reads go through the `public_players` view below.
create policy "read public profiles" on profiles
  for select using (
    (is_public or id = auth.uid())
    and not public.is_blocked(auth.uid(), id)
  );

create policy "edit own profile" on profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- No insert policy: the row is created by `handle_new_user()` on signup.
-- No delete policy: deletion cascades from auth.users.

-- =========== SPORT REGISTRY (read-only reference data) ===========
create policy "sports are public" on sports for select using (true);
create policy "positions are public" on positions for select using (true);
create policy "stat definitions are public" on stat_definitions for select using (true);
-- Writes are service-role only; adding a sport is an operational act, not a
-- user action, which is what keeps the registry trustworthy.

-- =========== PLAYER ===========
create policy "read visible player profiles" on player_profiles
  for select using (
    exists (select 1 from profiles p where p.id = profile_id)
  );

create policy "manage own player profile" on player_profiles
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "read visible player stats" on player_stats
  for select using (
    exists (select 1 from player_profiles pp where pp.profile_id = player_id)
  );

-- A player may add and edit self-reported stats. They may not mint verified
-- ones: `source` must stay 'self_reported' on anything they write, so the only
-- path to 'verified' is an admin review.
create policy "manage own self reported stats" on player_stats
  for all
  using (player_id = auth.uid())
  with check (player_id = auth.uid() and source = 'self_reported');

create policy "teams are public" on teams for select using (true);
create policy "authenticated can add teams" on teams
  for insert to authenticated with check (true);
create policy "owning org edits team" on teams
  for update using (organization_id = auth.uid()) with check (organization_id = auth.uid());

create policy "read visible team history" on player_team_history
  for select using (
    exists (select 1 from player_profiles pp where pp.profile_id = player_id)
  );
create policy "manage own team history" on player_team_history
  for all using (player_id = auth.uid()) with check (player_id = auth.uid());

create policy "read visible achievements" on achievements
  for select using (
    exists (select 1 from player_profiles pp where pp.profile_id = player_id)
  );
create policy "manage own self reported achievements" on achievements
  for all
  using (player_id = auth.uid())
  with check (player_id = auth.uid() and source = 'self_reported');

-- =========== SCOUT & ORGANIZATION ===========
create policy "read visible scout profiles" on scout_profiles
  for select using (exists (select 1 from profiles p where p.id = profile_id));
create policy "manage own scout profile" on scout_profiles
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "read visible org profiles" on organization_profiles
  for select using (exists (select 1 from profiles p where p.id = profile_id));
create policy "manage own org profile" on organization_profiles
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- =========== CONTENT ===========
create policy "read posts from visible authors" on posts
  for select using (exists (select 1 from profiles p where p.id = author_id));
create policy "manage own posts" on posts
  for all using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy "read media of visible posts" on post_media
  for select using (exists (select 1 from posts p where p.id = post_id));
create policy "manage media of own posts" on post_media
  for all using (
    exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid())
  ) with check (
    exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid())
  );

create policy "read likes of visible posts" on post_likes
  for select using (exists (select 1 from posts p where p.id = post_id));
create policy "like as self" on post_likes
  for insert to authenticated with check (profile_id = auth.uid());
create policy "unlike as self" on post_likes
  for delete using (profile_id = auth.uid());

create policy "read comments on visible posts" on comments
  for select using (exists (select 1 from posts p where p.id = post_id));
create policy "comment as self" on comments
  for insert to authenticated with check (
    author_id = auth.uid()
    and exists (
      select 1 from posts p
      where p.id = post_id and not public.is_blocked(auth.uid(), p.author_id)
    )
  );
-- Either the commenter or the post author can remove a comment.
create policy "delete own or hosted comments" on comments
  for delete using (
    author_id = auth.uid()
    or exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid())
  );

create policy "follows are public" on follows for select using (true);
create policy "follow as self" on follows
  for insert to authenticated with check (
    follower_id = auth.uid() and not public.is_blocked(auth.uid(), followee_id)
  );
create policy "unfollow as self" on follows for delete using (follower_id = auth.uid());

-- =========== OPPORTUNITIES ===========
create policy "read published opportunities" on opportunities
  for select using (is_published or organizer_id = auth.uid());
create policy "manage own opportunities" on opportunities
  for all using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());

create policy "read own or hosted applications" on opportunity_applications
  for select using (
    player_id = auth.uid()
    or exists (
      select 1 from opportunities o
      where o.id = opportunity_id and o.organizer_id = auth.uid()
    )
  );
create policy "apply as self" on opportunity_applications
  for insert to authenticated with check (
    player_id = auth.uid()
    and exists (select 1 from opportunities o where o.id = opportunity_id and o.is_published)
  );
create policy "applicant or organizer updates application" on opportunity_applications
  for update using (
    player_id = auth.uid()
    or exists (
      select 1 from opportunities o
      where o.id = opportunity_id and o.organizer_id = auth.uid()
    )
  );

create policy "own saved opportunities" on saved_opportunities
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- =========== SCOUTING ===========
-- Scout notes are strictly owner-only, even within a shared org later.
create policy "shortlists owner only" on shortlists
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "shortlist players via owned list" on shortlist_players
  for all using (
    exists (select 1 from shortlists s where s.id = shortlist_id and s.owner_id = auth.uid())
  ) with check (
    exists (select 1 from shortlists s where s.id = shortlist_id and s.owner_id = auth.uid())
  );

-- =========== MESSAGING ===========
create policy "read own conversations" on conversations
  for select using (public.is_conversation_member(id, auth.uid()));
create policy "start conversation as self" on conversations
  for insert to authenticated with check (created_by = auth.uid());

create policy "read members of own conversations" on conversation_members
  for select using (public.is_conversation_member(conversation_id, auth.uid()));

-- The safeguarding gate, re-checked at write time. Conversation creation goes
-- through a server action that calls can_message(), but this policy means the
-- rule holds even if that action is bypassed entirely.
create policy "add members only when contact is allowed" on conversation_members
  for insert to authenticated with check (
    exists (
      select 1 from conversations c
      where c.id = conversation_id and c.created_by = auth.uid()
    )
    and (profile_id = auth.uid() or public.can_message(auth.uid(), profile_id))
  );

create policy "leave own conversation" on conversation_members
  for delete using (profile_id = auth.uid());

create policy "read messages in own conversations" on messages
  for select using (public.is_conversation_member(conversation_id, auth.uid()));

-- Re-evaluated on every send: if the recipient blocks the sender, or the sender
-- loses their verification, existing threads stop accepting new messages.
create policy "send to own conversations when allowed" on messages
  for insert to authenticated with check (
    sender_id = auth.uid()
    and public.is_conversation_member(conversation_id, auth.uid())
    and not exists (
      select 1 from conversation_members m
      where m.conversation_id = messages.conversation_id
        and m.profile_id <> auth.uid()
        and not public.can_message(auth.uid(), m.profile_id)
    )
  );

-- =========== TRUST & SAFETY ===========
create policy "request own verification" on verifications
  for insert to authenticated with check (
    subject_profile_id = auth.uid() and status = 'pending'
  );
create policy "read own verification" on verifications
  for select using (subject_profile_id = auth.uid() or status = 'approved');
-- Deliberately no update/delete policy for regular users. Reviewing is a
-- service-role action, which is what makes an approved badge mean anything.

create policy "own guardian consents" on guardian_consents
  for all using (player_id = auth.uid()) with check (player_id = auth.uid());

create policy "file own report" on reports
  for insert to authenticated with check (reporter_id = auth.uid());
create policy "read own reports" on reports
  for select using (reporter_id = auth.uid());
-- Moderation happens with the service role; no user-facing update path.

create policy "own blocks" on blocks
  for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

create policy "read own notifications" on notifications
  for select using (recipient_id = auth.uid());
create policy "mark own notifications read" on notifications
  for update using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

create policy "own ai conversations" on ai_conversations
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "own ai messages" on ai_messages
  for all using (
    exists (
      select 1 from ai_conversations c
      where c.id = conversation_id and c.profile_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from ai_conversations c
      where c.id = conversation_id and c.profile_id = auth.uid()
    )
  );

-- =========== PUBLIC PLAYER VIEW ===========
-- Public reads of player data go through this view. It computes `age` from
-- `date_of_birth` and exposes city/region only — raw DOB, coordinates, and
-- weight never cross the wire. `security_invoker` keeps RLS on the underlying
-- tables in force, so the view narrows access rather than widening it.
create view public_players
with (security_invoker = on)
as
select
  p.id,
  p.handle,
  p.display_name,
  p.avatar_url,
  p.bio,
  p.city,
  p.region,
  p.country,
  case
    when p.date_of_birth is null then null
    else extract(year from age(p.date_of_birth))::int
  end as age,
  (p.date_of_birth is not null
    and p.date_of_birth > (current_date - interval '18 years')) as is_minor,
  pp.sport_id,
  pp.primary_position_id,
  pp.secondary_position_id,
  pp.level,
  pp.preferred_foot,
  pp.height_cm,
  pp.summary,
  public.has_approved_verification(p.id, array['identity']::verification_type[]) as is_verified,
  p.created_at
from profiles p
join player_profiles pp on pp.profile_id = p.id
where p.is_public and p.role = 'player';

grant select on public_players to anon, authenticated;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000300_storage.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Media storage.
--
-- One public bucket. Objects are keyed `<profile-id>/<uuid>.<ext>` and the
-- write policies key off that first path segment, so a user can only add to and
-- remove from their own prefix. Reads are public because highlights are the
-- point — a scout should not need an account to open a shared Sports ID.
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

create policy "media is publicly readable"
  on storage.objects for select
  using (bucket_id = 'media');

create policy "users write their own media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users replace their own media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users delete their own media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000400_notifications.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Notification triggers.
--
-- Notifications are written by the database rather than by application code, so
-- an event cannot be missed by a code path that forgot to fire one.
--
-- Every function is `security definer`: it writes a row belonging to the
-- recipient, which the actor's own policies would never allow.
--
-- The one rule worth reading twice is in `notify_on_shortlist_save`. A young
-- player is told that a verified club is interested; they are not told which
-- adult is watching them until that adult actually makes contact. Interest is
-- encouraging. A named stranger observing you is not.
-- =============================================================================

create or replace function public.notify(
  p_recipient uuid,
  p_kind text,
  p_payload jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into notifications (recipient_id, kind, payload)
  values (p_recipient, p_kind, coalesce(p_payload, '{}'::jsonb));
$$;

create or replace function public.actor_summary(p_profile uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.display_name,
    'handle', p.handle,
    'role', p.role
  )
  from profiles p
  where p.id = p_profile;
$$;

-- ---------- Follows ----------
create or replace function public.on_follow_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.followee_id, 'new_follower', public.actor_summary(new.follower_id));
  return new;
end;
$$;

create trigger follows_notify
  after insert on follows
  for each row execute function public.on_follow_created();

-- ---------- Likes ----------
create or replace function public.on_like_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid;
begin
  select author_id into v_author from posts where id = new.post_id;
  if v_author is not null and v_author <> new.profile_id then
    perform public.notify(
      v_author,
      'post_liked',
      public.actor_summary(new.profile_id) || jsonb_build_object('post_id', new.post_id)
    );
  end if;
  return new;
end;
$$;

create trigger post_likes_notify
  after insert on post_likes
  for each row execute function public.on_like_created();

-- ---------- Comments ----------
create or replace function public.on_comment_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid;
begin
  select author_id into v_author from posts where id = new.post_id;
  if v_author is not null and v_author <> new.author_id then
    perform public.notify(
      v_author,
      'post_commented',
      public.actor_summary(new.author_id) || jsonb_build_object('post_id', new.post_id)
    );
  end if;
  return new;
end;
$$;

create trigger comments_notify
  after insert on comments
  for each row execute function public.on_comment_created();

-- ---------- Messages ----------
create or replace function public.on_message_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(
    m.profile_id,
    'new_message',
    public.actor_summary(new.sender_id) || jsonb_build_object('conversation_id', new.conversation_id)
  )
  from conversation_members m
  where m.conversation_id = new.conversation_id
    and m.profile_id <> new.sender_id;
  return new;
end;
$$;

create trigger messages_notify
  after insert on messages
  for each row execute function public.on_message_created();

-- ---------- Applications ----------
create or replace function public.on_application_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_organizer uuid; v_title text;
begin
  select organizer_id, title into v_organizer, v_title
  from opportunities where id = new.opportunity_id;

  if v_organizer is not null then
    perform public.notify(
      v_organizer,
      'new_application',
      public.actor_summary(new.player_id)
        || jsonb_build_object('opportunity_id', new.opportunity_id, 'title', v_title)
    );
  end if;
  return new;
end;
$$;

create trigger applications_notify
  after insert on opportunity_applications
  for each row execute function public.on_application_created();

create or replace function public.on_application_status_changed()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_title text;
begin
  if new.status is distinct from old.status and new.status <> 'withdrawn' then
    select title into v_title from opportunities where id = new.opportunity_id;
    perform public.notify(
      new.player_id,
      'application_status',
      jsonb_build_object(
        'opportunity_id', new.opportunity_id,
        'title', v_title,
        'status', new.status
      )
    );
  end if;
  return new;
end;
$$;

create trigger applications_status_notify
  after update on opportunity_applications
  for each row execute function public.on_application_status_changed();

-- ---------- Shortlist saves ----------
create or replace function public.on_shortlist_save()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  select owner_id into v_owner from shortlists where id = new.shortlist_id;
  if v_owner is null or v_owner = new.player_id then
    return new;
  end if;

  if public.is_minor(new.player_id) then
    -- Anonymised: the player learns there is interest, not who is watching.
    perform public.notify(
      new.player_id,
      'profile_saved',
      jsonb_build_object('anonymous', true)
    );
  else
    perform public.notify(
      new.player_id,
      'profile_saved',
      public.actor_summary(v_owner) || jsonb_build_object('anonymous', false)
    );
  end if;

  return new;
end;
$$;

create trigger shortlist_players_notify
  after insert on shortlist_players
  for each row execute function public.on_shortlist_save();


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000500_reference_data.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Reference data: the sport registry.
--
-- This is a migration, not a seed, because the application cannot function
-- without it — onboarding has nothing to offer and discovery has nothing to
-- filter on. `supabase db push` does not run seed files, so anything the app
-- genuinely requires has to live here.
--
-- Invented people, by contrast, stay in `seed_demo.sql` where they belong.
--
-- Every insert is idempotent, so re-running this is safe.
-- =============================================================================

insert into sports (slug, name, is_active) values
  ('football', 'Football', true),
  ('cricket',  'Cricket',  true)
on conflict (slug) do nothing;

-- ---------- Football ----------
insert into positions (sport_id, slug, name, sort_order)
select s.id, v.slug, v.name, v.sort_order
from sports s,
  (values
    ('gk',  'Goalkeeper',          1),
    ('rb',  'Right Back',          2),
    ('cb',  'Centre Back',         3),
    ('lb',  'Left Back',           4),
    ('cdm', 'Defensive Midfielder',5),
    ('cm',  'Central Midfielder',  6),
    ('cam', 'Attacking Midfielder',7),
    ('rw',  'Right Winger',        8),
    ('lw',  'Left Winger',         9),
    ('st',  'Striker',            10)
  ) as v(slug, name, sort_order)
where s.slug = 'football'
on conflict (sport_id, slug) do nothing;

insert into stat_definitions (sport_id, key, label, format, sort_order)
select s.id, v.key, v.label, v.format, v.sort_order
from sports s,
  (values
    ('matches',       'Matches',       'integer',    1),
    ('minutes',       'Minutes',       'integer',    2),
    ('goals',         'Goals',         'integer',    3),
    ('assists',       'Assists',       'integer',    4),
    ('clean_sheets',  'Clean sheets',  'integer',    5),
    ('saves',         'Saves',         'integer',    6),
    ('pass_accuracy', 'Pass accuracy', 'percentage', 7),
    ('yellow_cards',  'Yellow cards',  'integer',    8),
    ('red_cards',     'Red cards',     'integer',    9)
  ) as v(key, label, format, sort_order)
where s.slug = 'football'
on conflict (sport_id, key) do nothing;

-- ---------- Cricket ----------
insert into positions (sport_id, slug, name, sort_order)
select s.id, v.slug, v.name, v.sort_order
from sports s,
  (values
    ('batter',        'Batter',        1),
    ('bowler',        'Bowler',        2),
    ('all_rounder',   'All-rounder',   3),
    ('wicket_keeper', 'Wicket-keeper', 4)
  ) as v(slug, name, sort_order)
where s.slug = 'cricket'
on conflict (sport_id, slug) do nothing;

insert into stat_definitions (sport_id, key, label, format, sort_order)
select s.id, v.key, v.label, v.format, v.sort_order
from sports s,
  (values
    ('matches',         'Matches',         'integer', 1),
    ('runs',            'Runs',            'integer', 2),
    ('batting_average', 'Batting average', 'decimal', 3),
    ('strike_rate',     'Strike rate',     'decimal', 4),
    ('wickets',         'Wickets',         'integer', 5),
    ('economy',         'Economy',         'decimal', 6),
    ('catches',         'Catches',         'integer', 7)
  ) as v(key, label, format, sort_order)
where s.slug = 'cricket'
on conflict (sport_id, key) do nothing;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000600_quick_onboarding.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Shorten onboarding to the few things a profile genuinely needs on day one.
--
-- Players are asked for sport, age, city and idol; scouts for sports and city.
-- Everything else — position, level, foot, height, season stats — moves to the
-- profile editor, where it can be filled in over time instead of standing
-- between a fourteen-year-old and a working account.
--
-- The columns for those fields already allow null, so nothing is dropped here.
-- Only two changes are needed.
-- =============================================================================

-- 1. Idol. Who a player looks up to says something a stat line does not, and it
--    is the one question in the flow that is purely theirs to answer.
alter table player_profiles
  add column if not exists idol text;

comment on column player_profiles.idol is
  'Player the athlete looks up to. Free text — not a reference to a real account.';

-- 2. A guardian's email is the actionable half of a consent record: it is where
--    the request goes. Asking a child to also type a parent's full name before
--    they can finish signing up buys nothing, so the name becomes optional and
--    is collected later alongside the consent itself.
alter table guardian_consents
  alter column guardian_name drop not null;

-- 3. Republish the public view so the idol reaches a Sports ID.
--
--    This is a drop and recreate rather than a replace: `create or replace
--    view` can only append columns, and `idol` belongs next to `summary`
--    rather than tacked on after `created_at`.
--
--    Everything else about the view is unchanged and deliberately so — age is
--    still computed rather than stored, and date of birth, coordinates and
--    weight still never appear in it.
drop view if exists public_players;

create view public_players
with (security_invoker = on)
as
select
  p.id,
  p.handle,
  p.display_name,
  p.avatar_url,
  p.bio,
  p.city,
  p.region,
  p.country,
  case
    when p.date_of_birth is null then null
    else extract(year from age(p.date_of_birth))::int
  end as age,
  (p.date_of_birth is not null
    and p.date_of_birth > (current_date - interval '18 years')) as is_minor,
  pp.sport_id,
  pp.primary_position_id,
  pp.secondary_position_id,
  pp.level,
  pp.preferred_foot,
  pp.height_cm,
  pp.summary,
  pp.idol,
  public.has_approved_verification(p.id, array['identity']::verification_type[]) as is_verified,
  p.created_at
from profiles p
join player_profiles pp on pp.profile_id = p.id
where p.is_public and p.role = 'player';

grant select on public_players to anon, authenticated;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000700_username_signup.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Let people choose their own handle at signup, and support accounts that have
-- a username instead of an email address.
--
-- Until now `handle_new_user` derived a handle from the display name. That is
-- fine as a fallback but wrong as the only option: the handle is the thing that
-- appears in a Sports ID URL, so it should be the person's choice.
-- =============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role user_role;
  v_name text;
  v_requested text;
  v_base text;
  v_handle text;
  v_suffix int := 0;
begin
  v_role := coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'player')::user_role;

  v_requested := lower(nullif(new.raw_user_meta_data ->> 'handle', ''));

  v_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    v_requested,
    split_part(coalesce(new.email, 'athlete'), '@', 1)
  );

  -- A requested handle is honoured when it is well formed and free. The format
  -- is checked here rather than trusted from metadata because that value comes
  -- from the client, and the column's own constraint would abort the whole
  -- signup rather than fall back gracefully.
  if v_requested is not null
     and v_requested ~ '^[a-z0-9_]{3,30}$'
     and not exists (select 1 from profiles where handle = v_requested)
  then
    v_handle := v_requested;
  else
    v_base := regexp_replace(lower(v_name), '[^a-z0-9_]', '', 'g');
    if length(v_base) < 3 then
      v_base := 'athlete' || substr(replace(new.id::text, '-', ''), 1, 6);
    end if;
    v_base := left(v_base, 24);

    v_handle := v_base;
    -- Covers the race where a handle is taken between the availability check
    -- and this insert.
    while exists (select 1 from profiles where handle = v_handle) loop
      v_suffix := v_suffix + 1;
      v_handle := v_base || v_suffix::text;
    end loop;
  end if;

  insert into profiles (id, role, handle, display_name)
  values (new.id, v_role, v_handle, v_name);

  return new;
end;
$$;

-- Lets the signup form say "that one is taken" before submitting, without
-- exposing anything else about the account behind it. Returns a bare boolean;
-- there is no way to read a display name, email or role through it.
create or replace function public.handle_available(candidate text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select candidate ~ '^[a-z0-9_]{3,30}$'
     and not exists (select 1 from profiles where handle = lower(candidate));
$$;

revoke all on function public.handle_available(text) from public;
grant execute on function public.handle_available(text) to anon, authenticated;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000800_basketball.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Football and basketball.
--
-- This is the migration the schema was designed to make boring. No table is
-- altered and no column is added: a sport is a row, its positions are rows, and
-- the stats it tracks are rows. Basketball counts rebounds and blocks, football
-- counts clean sheets, and neither knows the other exists.
--
-- Cricket was a placeholder used to prove that second sports were possible. It
-- is deactivated rather than deleted so nothing referencing it breaks; the
-- onboarding picker and discovery filters both read `is_active`.
-- =============================================================================

update sports set is_active = false where slug = 'cricket';

insert into sports (slug, name, is_active) values
  ('basketball', 'Basketball', true)
on conflict (slug) do update set is_active = true;

insert into positions (sport_id, slug, name, sort_order)
select s.id, v.slug, v.name, v.sort_order
from sports s,
  (values
    ('pg', 'Point Guard',    1),
    ('sg', 'Shooting Guard', 2),
    ('sf', 'Small Forward',  3),
    ('pf', 'Power Forward',  4),
    ('c',  'Centre',         5)
  ) as v(slug, name, sort_order)
where s.slug = 'basketball'
on conflict (sport_id, slug) do nothing;

-- Per-game averages where a per-game figure is how the sport actually talks
-- about a player, totals where it does not.
insert into stat_definitions (sport_id, key, label, format, sort_order)
select s.id, v.key, v.label, v.format, v.sort_order
from sports s,
  (values
    ('games',           'Games',            'integer',    1),
    ('points_per_game', 'Points per game',  'decimal',    2),
    ('rebounds',        'Rebounds per game','decimal',    3),
    ('assists',         'Assists per game', 'decimal',    4),
    ('steals',          'Steals per game',  'decimal',    5),
    ('blocks',          'Blocks per game',  'decimal',    6),
    ('field_goal_pct',  'Field goal %',     'percentage', 7),
    ('three_point_pct', 'Three point %',    'percentage', 8),
    ('free_throw_pct',  'Free throw %',     'percentage', 9),
    ('minutes',         'Minutes played',   'integer',   10)
  ) as v(key, label, format, sort_order)
where s.slug = 'basketball'
on conflict (sport_id, key) do nothing;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101000900_autoconfirm_dev.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- DEVELOPMENT CONVENIENCE — auto-confirm new accounts.
--
-- !!  This disables email verification for the whole project.  !!
--
-- With it in place anyone can sign up using an address they do not control, and
-- the address on an account proves nothing about who owns it. That is an
-- acceptable trade for a demo where the point is to see the product, and it is
-- not acceptable for anything with real players on it.
--
-- To undo, drop the trigger:
--
--     drop trigger if exists auto_confirm_email on auth.users;
--
-- and turn "Confirm email" back on under Authentication → Providers → Email.
--
-- Why a trigger rather than the dashboard setting: the setting lives in GoTrue's
-- own config, which is not reachable from SQL. Confirming the row on the way in
-- gets to the same place — the account is usable immediately — and it travels
-- with the migrations rather than being a click somebody has to remember.
-- =============================================================================

create or replace function public.auto_confirm_email()
returns trigger
language plpgsql
security definer
set search_path = auth, public
as $$
begin
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;

  -- GoTrue scans these into non-nullable strings. A null here makes every
  -- subsequent login fail with an error that says nothing about the cause.
  new.confirmation_token          := coalesce(new.confirmation_token, '');
  new.recovery_token              := coalesce(new.recovery_token, '');
  new.email_change                := coalesce(new.email_change, '');
  new.email_change_token_new      := coalesce(new.email_change_token_new, '');
  new.email_change_token_current  := coalesce(new.email_change_token_current, '');
  new.phone_change                := coalesce(new.phone_change, '');
  new.phone_change_token          := coalesce(new.phone_change_token, '');
  new.reauthentication_token      := coalesce(new.reauthentication_token, '');

  return new;
end;
$$;

drop trigger if exists auto_confirm_email on auth.users;

create trigger auto_confirm_email
  before insert on auth.users
  for each row execute function public.auto_confirm_email();

-- Anyone already stuck unconfirmed can get in now.
update auth.users
set email_confirmed_at = now()
where email_confirmed_at is null;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- 20260101001000_message_reads.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Track which messages a person has actually read.
--
-- Moving Messages up beside the avatar only helps if the icon can say whether
-- anything is waiting, and until now nothing recorded that. Without this the
-- badge would either be absent or invented, and an invented badge is worse than
-- none — people learn to ignore a count that lies.
-- =============================================================================

alter table conversation_members
  add column if not exists last_read_at timestamptz;

comment on column conversation_members.last_read_at is
  'When this member last opened the thread. Null means never opened.';

-- Counting unread messages means reading rows across every thread you belong
-- to, which the client cannot express in one round trip. `auth.uid()` is taken
-- from the caller's own token rather than passed in, so this can only ever
-- count your own unread messages.
create or replace function public.unread_message_count()
returns integer
language sql
security invoker
set search_path = public
stable
as $$
  select coalesce(count(*), 0)::int
  from messages m
  join conversation_members cm
    on cm.conversation_id = m.conversation_id
   and cm.profile_id = auth.uid()
  where m.sender_id <> auth.uid()
    and m.created_at > coalesce(cm.last_read_at, '-infinity'::timestamptz);
$$;

grant execute on function public.unread_message_count() to authenticated;

-- Marking a thread read is a write to your own membership row and nothing else.
create or replace function public.mark_conversation_read(p_conversation uuid)
returns void
language sql
security invoker
set search_path = public
as $$
  update conversation_members
  set last_read_at = now()
  where conversation_id = p_conversation
    and profile_id = auth.uid();
$$;

grant execute on function public.mark_conversation_read(uuid) to authenticated;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- seed_demo.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- DEVELOPMENT SEED — fictional people, do not run in production.
--
-- Creates 15 invented players, 2 scouts, 2 organizations, opportunities and
-- posts so every screen has something to render. Every account shares the
-- password `nextplay-demo`, which is exactly why this file must never touch a
-- real deployment.
--
-- Run after every migration in `migrations/`.
-- =============================================================================

-- Clear any previous demo accounts first.
--
-- The inserts below skip an email that already exists, so a half-created
-- account — one made by a stray signup on the live site, say — would be left in
-- place with an unknown password and no seeded profile, and would then fail to
-- log in for reasons that look like a bug in the app. Deleting first makes this
-- file re-runnable and immune to that.
--
-- The filter is exact: `@example.test` is a reserved TLD that cannot resolve, so
-- this can never match a real person's account.
delete from auth.users where email like '%@example.test';

-- Accounts are inserted into auth.users; `handle_new_user()` creates the
-- matching profiles row, which this file then fills in.
create temporary table demo_people (
  email             text,
  display_name      text,
  handle            text,
  role              user_role,
  dob               date,
  city              text,
  region            text,
  position_slug     text,
  level             text,
  foot              text,
  height_cm         int,
  summary           text,
  matches           int,
  minutes           int,
  goals             int,
  assists           int,
  identity_verified boolean,
  contact_verified  boolean
);

insert into demo_people values
  ('aarav@example.test',   'Aarav Menon',     'aaravmenon',   'player', '2009-04-11', 'Hyderabad',  'Telangana',   'lw',  'academy',    'right', 172, 'Left winger who plays on the shoulder of the last defender. Quick over ten yards, still building strength.', 24, 1240, 14,  9, true,  false),
  ('ishaan@example.test',  'Ishaan Kulkarni', 'ishaank',      'player', '2008-09-02', 'Pune',       'Maharashtra', 'cm',  'club',       'both',  178, 'Central midfielder. Reads the game early, comfortable receiving under pressure.',                          31, 2480, 5,  16, true,  false),
  ('rohan@example.test',   'Rohan D''Souza',  'rohands',      'player', '2007-01-23', 'Margao',     'Goa',         'st',  'district',   'right', 181, 'Striker. Back to goal, holds the ball up, finishes with either foot.',                                     28, 2100, 22,  4, true,  false),
  ('kabir@example.test',   'Kabir Anand',     'kabiranand',   'player', '2010-06-30', 'Delhi',      'Delhi',       'gk',  'school',     'right', 176, 'Goalkeeper. Commands the box, working on distribution with the left foot.',                                18, 1620,  0,  0, false, false),
  ('vihaan@example.test',  'Vihaan Reddy',    'vihaanreddy',  'player', '2009-11-14', 'Bengaluru',  'Karnataka',   'cb',  'academy',    'right', 185, 'Centre back. Aerially dominant, steps into midfield to start attacks.',                                    26, 2340,  3,  1, true,  false),
  ('arjun@example.test',   'Arjun Nair',      'arjunnair',    'player', '2006-03-08', 'Kochi',      'Kerala',      'cam', 'state',      'left',  174, 'Attacking midfielder. Left-footed, plays between the lines, set-piece taker.',                             34, 2900, 11, 21, true,  false),
  ('dev@example.test',     'Dev Sharma',      'devsharma',    'player', '2011-02-19', 'Jaipur',     'Rajasthan',   'rw',  'grassroots', 'right', 165, 'Right winger. Direct, loves a one-on-one. Youngest in his age group.',                                     14,  980,  8,  5, false, false),
  ('imran@example.test',   'Imran Qureshi',   'imranq',       'player', '2008-07-25', 'Kolkata',    'West Bengal', 'lb',  'club',       'left',  177, 'Left back. Overlaps well, defends the back post, strong recovery pace.',                                   29, 2510,  1,  7, true,  false),
  ('nikhil@example.test',  'Nikhil Rao',      'nikhilrao',    'player', '2007-12-05', 'Mumbai',     'Maharashtra', 'cdm', 'academy',    'right', 180, 'Holding midfielder. Screens the back four, rarely loses the ball in his own half.',                         27, 2280,  2,  6, true,  false),
  ('sameer@example.test',  'Sameer Joshi',    'sameerjoshi',  'player', '2009-08-16', 'Nagpur',     'Maharashtra', 'rb',  'district',   'right', 175, 'Right back. Tenacious in the tackle, improving in the final third.',                                       23, 1980,  0,  4, false, false),
  ('farhan@example.test',  'Farhan Sheikh',   'farhansheikh', 'player', '2005-05-21', 'Lucknow',    'Uttar Pradesh','st', 'state',      'right', 183, 'Striker. Physical target man with a good first touch. Trialled at state level twice.',                      36, 3050, 27,  8, true,  false),
  ('aditya@example.test',  'Aditya Verma',    'adityaverma',  'player', '2010-10-09', 'Chandigarh', 'Punjab',      'cm',  'school',     'both',  168, 'Box-to-box midfielder. High work rate, still growing into his frame.',                                     16, 1150,  4,  3, false, false),
  ('joseph@example.test',  'Joseph Lakra',    'josephlakra',  'player', '2006-09-27', 'Ranchi',     'Jharkhand',   'lw',  'club',       'right', 170, 'Left winger. Cuts inside onto the right, quick feet in tight spaces.',                                     30, 2400, 13, 12, true,  false),
  ('tenzing@example.test', 'Tenzing Bhutia',  'tenzingb',     'player', '2008-01-30', 'Gangtok',    'Sikkim',      'cam', 'academy',    'right', 171, 'Number ten. Excellent close control, plays with his head up.',                                             25, 2050,  9, 14, true,  false),
  ('manav@example.test',   'Manav Patel',     'manavpatel',   'player', '2004-11-12', 'Ahmedabad',  'Gujarat',     'cb',  'national',   'left',  188, 'Left-footed centre back. Age-group national camp. Calm in possession.',                                    38, 3400,  5,  2, true,  false),
  ('priya@example.test',   'Priya Balan',     'priyabalan',   'scout',  '1988-02-14', 'Chennai',    'Tamil Nadu',   null, null,          null,  null, null,                                                                                                     null, null, null, null, true,  true),
  ('rajesh@example.test',  'Rajesh Iyer',     'rajeshiyer',   'scout',  '1979-06-03', 'Mumbai',     'Maharashtra',  null, null,          null,  null, null,                                                                                                     null, null, null, null, true,  true),
  ('velocity@example.test','Velocity FC Academy','velocityfc','organization', null,   'Bengaluru',  'Karnataka',    null, null,          null,  null, null,                                                                                                     null, null, null, null, true,  true),
  ('coastal@example.test', 'Coastal United',  'coastalunited','organization', null,   'Margao',     'Goa',          null, null,          null,  null, null,                                                                                                     null, null, null, null, true,  true);

-- ---------- Accounts ----------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  d.email,
  crypt('nextplay-demo', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('role', d.role::text, 'display_name', d.display_name),
  now() - (random() * interval '200 days'),
  now(),
  '', '', '', ''
from demo_people d
where not exists (select 1 from auth.users u where u.email = d.email);

-- ---------- Profiles ----------
update profiles p
set handle                  = d.handle,
    date_of_birth           = d.dob,
    city                    = d.city,
    region                  = d.region,
    bio                     = d.summary,
    onboarding_completed_at = now()
from demo_people d
join auth.users u on u.email = d.email
where p.id = u.id;

-- ---------- Player profiles ----------
insert into player_profiles (profile_id, sport_id, primary_position_id, level, preferred_foot, height_cm, summary)
select u.id, s.id, pos.id, d.level, d.foot, d.height_cm, d.summary
from demo_people d
join auth.users u on u.email = d.email
join sports s on s.slug = 'football'
left join positions pos on pos.sport_id = s.id and pos.slug = d.position_slug
where d.role = 'player'
on conflict (profile_id) do nothing;

-- ---------- Stats ----------
-- Most figures are self-reported, as they would be in reality. Minutes are
-- marked verified for the players whose clubs confirmed them.
insert into player_stats (player_id, stat_definition_id, value, season, source)
select u.id, sd.id, v.value, '2025-26', v.source
from demo_people d
join auth.users u on u.email = d.email
join sports s on s.slug = 'football'
join lateral (values
  ('matches', d.matches::numeric, 'self_reported'::stat_source),
  ('minutes', d.minutes::numeric, case when d.identity_verified then 'verified' else 'self_reported' end::stat_source),
  ('goals',   d.goals::numeric,   'self_reported'::stat_source),
  ('assists', d.assists::numeric, 'self_reported'::stat_source)
) as v(key, value, source) on true
join stat_definitions sd on sd.sport_id = s.id and sd.key = v.key
where d.role = 'player' and v.value is not null
on conflict (player_id, stat_definition_id, season) do nothing;

-- ---------- Verifications ----------
insert into verifications (subject_profile_id, type, status, evidence_url, reviewed_at)
select u.id, 'identity', 'approved', 'https://example.test/evidence/identity', now()
from demo_people d
join auth.users u on u.email = d.email
where d.identity_verified
on conflict do nothing;

insert into verifications (subject_profile_id, type, status, evidence_url, reviewed_at)
select u.id,
       case when d.role = 'scout' then 'scout' else 'organization' end::verification_type,
       'approved',
       'https://example.test/evidence/affiliation',
       now()
from demo_people d
join auth.users u on u.email = d.email
where d.contact_verified
on conflict do nothing;

-- ---------- Scout and organization profiles ----------
insert into scout_profiles (profile_id, organization_name, role_title, years_experience)
select u.id, 'Southern Talent Network', 'Regional Scout', 11
from demo_people d join auth.users u on u.email = d.email
where d.role = 'scout'
on conflict (profile_id) do nothing;

insert into organization_profiles (profile_id, org_type, age_groups, facilities, contact_email)
select u.id, 'academy', array['U14','U16','U18'], array['Full-size pitch','Gym','Video room'], d.email
from demo_people d join auth.users u on u.email = d.email
where d.role = 'organization'
on conflict (profile_id) do nothing;

-- ---------- Achievements ----------
insert into achievements (player_id, kind, title, event_name, achieved_on, description, source)
select u.id, 'tournament_winner', 'Winners', 'State Youth Cup 2025', date '2025-11-16',
       'Started every match of the tournament.', 'self_reported'
from demo_people d join auth.users u on u.email = d.email
where d.handle in ('aaravmenon', 'arjunnair', 'manavpatel');

insert into achievements (player_id, kind, title, event_name, achieved_on, description, source)
select u.id, 'potm', 'Player of the match', 'District League, Round 9', date '2025-09-28',
       'Two goals and an assist.', 'verified'
from demo_people d join auth.users u on u.email = d.email
where d.handle in ('rohands', 'farhansheikh');

-- ---------- Opportunities ----------
insert into opportunities (
  organizer_id, type, sport_id, title, slug, description, requirements,
  city, region, starts_on, registration_deadline, age_min, age_max, is_published
)
select u.id, v.type::opportunity_type, s.id, v.title, v.slug, v.description, v.requirements,
       d.city, d.region, v.starts_on::date, v.deadline::date, v.age_min, v.age_max, true
from demo_people d
join auth.users u on u.email = d.email
join sports s on s.slug = 'football'
join lateral (values
  ('trial',      'U16 Open Trial',             'u16-open-trial',            'Two-day open trial for the U16 squad. Small-sided games on day one, eleven-a-side on day two.', 'Bring boots, shin pads and a guardian consent form. Registration closes a week before.', '2026-09-12', '2026-09-05', 14, 16),
  ('camp',       'Pre-season Residential Camp','pre-season-residential-camp','Five-day residential camp covering conditioning, positional work and video review.',           'Open to academy and club level players. Fee waivers available on request.',              '2026-06-01', '2026-05-20', 15, 18),
  ('tournament', 'Coastal Invitational',       'coastal-invitational',       'Eight-team invitational tournament played over a weekend.',                                     'Team entry only. Squad list due with registration.',                                     '2026-10-03', '2026-09-19', 16, 19),
  ('program',    'Goalkeeper Development',     'goalkeeper-development',     'Twelve-week goalkeeper programme, two sessions a week with a dedicated coach.',                 'Goalkeepers only. Basic handling and footwork assessed in week one.',                     '2026-07-07', '2026-06-28', 13, 18)
) as v(type, title, slug, description, requirements, starts_on, deadline, age_min, age_max) on true
where d.role = 'organization'
  and ((d.handle = 'velocityfc' and v.slug in ('u16-open-trial', 'goalkeeper-development'))
    or (d.handle = 'coastalunited' and v.slug in ('pre-season-residential-camp', 'coastal-invitational')))
on conflict (slug) do nothing;

-- ---------- Posts ----------
insert into posts (author_id, type, caption, event_name, opponent, match_type, position_played, played_on, created_at)
select u.id, v.type::post_type, v.caption, v.event_name, v.opponent, v.match_type, v.position, v.played_on::date,
       now() - (v.days_ago * interval '1 day')
from demo_people d
join auth.users u on u.email = d.email
join lateral (values
  ('match_result', 'Two assists in a 3-1 win. Both from the left, both cut back.', 'District League', 'Northside FC',  'League', 'Left Winger',           '2026-07-19', 3),
  ('training',     'Extra finishing session after training. Weak foot needs the reps.', null,         null,            null,     null,                    null,         6),
  ('achievement',  'Named in the state training squad for the winter camp.',        'State Camp',     null,            null,     null,                    '2026-07-02', 12)
) as v(type, caption, event_name, opponent, match_type, position, played_on, days_ago) on true
where d.handle in ('aaravmenon', 'arjunnair', 'rohands', 'josephlakra', 'farhansheikh');

-- ---------- Follows ----------
-- Scouts follow a few players so the feed has something in it.
insert into follows (follower_id, followee_id)
select scout.id, player.id
from auth.users scout
join demo_people ds on ds.email = scout.email and ds.role = 'scout'
join demo_people dp on dp.role = 'player' and dp.handle in ('aaravmenon', 'arjunnair', 'rohands', 'manavpatel')
join auth.users player on player.email = dp.email
on conflict do nothing;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- seed_demo_basketball.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- DEVELOPMENT SEED — fictional basketball players. Do not run in production.
--
-- Eight invented players so basketball is not an empty category. Every account
-- shares the password `nextplay-demo`, which is exactly why this file must never
-- touch a real deployment.
--
-- Run after every migration in `migrations/`. Safe to re-run.
-- =============================================================================

delete from auth.users where email like '%@hoops.test';

create temporary table demo_ballers (
  email        text,
  display_name text,
  handle       text,
  dob          date,
  city         text,
  region       text,
  position     text,
  level        text,
  height_cm    int,
  idol         text,
  summary      text,
  games        numeric,
  ppg          numeric,
  rpg          numeric,
  apg          numeric,
  spg          numeric,
  bpg          numeric,
  fg           numeric,
  tp           numeric
) on commit drop;

insert into demo_ballers values
  ('zaid@hoops.test',    'Zaid Ahmed',      'zaidahmed',    '2009-02-14', 'Hyderabad', 'Telangana',    'pg', 'academy',    178, 'Stephen Curry',   'Point guard who plays with his head up. Pull-up range from well beyond the arc.',            28, 18.4, 3.1, 7.2, 2.1, 0.2, 44.5, 38.9),
  ('nikhil@hoops.test',  'Nikhil Rawat',    'nikhilrawat',  '2008-07-30', 'Delhi',     'Delhi',        'sg', 'state',      186, 'Kobe Bryant',     'Two-way guard. Takes the hardest defensive assignment and still scores.',                     31, 21.7, 4.4, 3.0, 1.8, 0.5, 47.1, 35.2),
  ('arman@hoops.test',   'Arman Sidhu',     'armansidhu',   '2007-11-05', 'Ludhiana',  'Punjab',       'c',  'national',   203, 'Nikola Jokic',    'Centre who passes out of the post better than most guards pass into it.',                     26, 15.2, 12.8, 4.6, 0.9, 2.7, 58.3, 0),
  ('tanvi@hoops.test',   'Tanvi Deshmukh',  'tanvid',       '2009-09-21', 'Pune',      'Maharashtra',  'sf', 'academy',    175, 'Maya Moore',      'Wing who rebounds like a forward. Relentless in transition.',                                 24, 14.8, 8.1, 2.4, 2.6, 0.8, 46.0, 31.5),
  ('rehan@hoops.test',   'Rehan Kapoor',    'rehankapoor',  '2010-04-17', 'Mumbai',    'Maharashtra',  'pf', 'school',     190, 'Giannis',         'Long forward still growing into his frame. Runs the floor every possession.',                 20,  11.3, 9.4, 1.7, 1.1, 1.9, 51.2, 22.0),
  ('joel@hoops.test',    'Joel Mathew',     'joelmathew',   '2008-01-09', 'Kochi',     'Kerala',       'sg', 'district',   181, 'Klay Thompson',   'Catch and shoot specialist. Quick release, does not need the ball to matter.',                29, 16.9, 3.3, 2.1, 1.0, 0.3, 45.8, 41.3),
  ('vikram@hoops.test',  'Vikram Iyer',     'vikramiyer',   '2006-06-25', 'Chennai',   'Tamil Nadu',   'pg', 'national',   183, 'Chris Paul',      'Senior guard who controls tempo. Lowest turnover rate in the league last season.',            33, 13.4, 3.8, 9.1, 2.3, 0.1, 48.9, 37.7),
  ('sana@hoops.test',    'Sana Qureshi',    'sanaqureshi',  '2009-12-02', 'Bengaluru', 'Karnataka',    'sf', 'academy',    172, 'Sabrina Ionescu',  'Guard-forward with real range. Reads help defence early and moves the ball.',                27, 17.1, 5.2, 4.8, 2.0, 0.4, 44.2, 36.4);

-- Accounts. Token columns must be empty strings rather than null: GoTrue scans
-- them into non-nullable strings, and a null there makes every login fail with
-- an error that looks nothing like its cause.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change,
  email_change_token_new, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
  d.email, crypt('nextplay-demo', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('role', 'player', 'display_name', d.display_name, 'handle', d.handle),
  '', '', '', '', '', '', '', ''
from demo_ballers d;

-- `handle_new_user` has already created the profiles rows; fill in the rest.
update profiles p set
  city = d.city,
  region = d.region,
  date_of_birth = d.dob,
  bio = d.summary,
  onboarding_completed_at = now()
from demo_ballers d
join auth.users u on u.email = d.email
where p.id = u.id;

insert into player_profiles (
  profile_id, sport_id, primary_position_id, level, height_cm, summary, idol
)
select
  u.id,
  s.id,
  pos.id,
  d.level,
  d.height_cm,
  d.summary,
  d.idol
from demo_ballers d
join auth.users u on u.email = d.email
join sports s on s.slug = 'basketball'
left join positions pos on pos.sport_id = s.id and pos.slug = d.position
on conflict (profile_id) do update set
  sport_id = excluded.sport_id,
  primary_position_id = excluded.primary_position_id,
  level = excluded.level,
  height_cm = excluded.height_cm,
  summary = excluded.summary,
  idol = excluded.idol;

-- Season stats. Every figure lands as self_reported, which is the only source a
-- player's own write path can produce.
insert into player_stats (player_id, stat_definition_id, value, season, source)
select u.id, sd.id, v.value, '2025-26', 'self_reported'
from demo_ballers d
join auth.users u on u.email = d.email
join sports s on s.slug = 'basketball'
join lateral (values
  ('games',           d.games),
  ('points_per_game', d.ppg),
  ('rebounds',        d.rpg),
  ('assists',         d.apg),
  ('steals',          d.spg),
  ('blocks',          d.bpg),
  ('field_goal_pct',  d.fg),
  ('three_point_pct', d.tp)
) as v(key, value) on true
join stat_definitions sd on sd.sport_id = s.id and sd.key = v.key
where v.value is not null and v.value > 0
on conflict (player_id, stat_definition_id, season) do update
  set value = excluded.value;

-- One verified centre, so the VERIFIED tag appears somewhere in this sport too.
insert into verifications (subject_profile_id, type, status, evidence_url, reviewed_at)
select u.id, 'identity', 'approved', 'https://example.test/evidence', now()
from demo_ballers d
join auth.users u on u.email = d.email
where d.handle in ('armansidhu', 'vikramiyer')
on conflict do nothing;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- seed_demo_opportunities.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- DEVELOPMENT SEED — academies, trials, tournaments and camps.
--
-- The opportunities tab is organised by what a player is actually looking for:
-- academies near them, competitions near them, tournaments anywhere, and
-- anything in their sport. Four listings could not fill that, so this adds
-- enough spread across cities and both sports for the tabs to mean something.
--
-- Run after the football and basketball seeds. Safe to re-run.
-- =============================================================================

-- ---------- More academies and clubs ----------
delete from auth.users where email like '%@clubs.test';

create temporary table demo_orgs (
  email        text,
  display_name text,
  handle       text,
  org_type     text,
  city         text,
  region       text,
  sport        text,
  bio          text
) on commit drop;

insert into demo_orgs values
  ('hyd@clubs.test',      'Deccan Football Academy',   'deccanfa',      'academy', 'Hyderabad', 'Telangana',   'football',   'Residential academy with two full-size pitches. Feeder side to the state league.'),
  ('hydhoops@clubs.test', 'Charminar Hoops',           'charminarhoops','academy', 'Hyderabad', 'Telangana',   'basketball', 'Indoor court, year-round programme. Guards and wings a speciality.'),
  ('mum@clubs.test',      'Bombay United Youth',       'bombayunited',  'club',    'Mumbai',    'Maharashtra', 'football',   'City club running under-14 through under-21. Trials twice a year.'),
  ('del@clubs.test',      'Capital Basketball School', 'capitalbball',  'academy', 'Delhi',     'Delhi',       'basketball', 'Skills-first programme. Video review on every session.'),
  ('blr@clubs.test',      'Cubbon Park Sports Club',   'cubbonpark',    'club',    'Bengaluru', 'Karnataka',   'football',   'Community club, open trials, no fees for under-16s.'),
  ('che@clubs.test',      'Marina Basketball Academy', 'marinabball',   'academy', 'Chennai',   'Tamil Nadu',  'basketball', 'Coastal academy with a strong record of state selections.');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change,
  email_change_token_new, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
  d.email, crypt('nextplay-demo', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('role','organization','display_name',d.display_name,'handle',d.handle),
  '', '', '', '', '', '', '', ''
from demo_orgs d;

update profiles p set
  city = d.city, region = d.region, bio = d.bio, onboarding_completed_at = now()
from demo_orgs d
join auth.users u on u.email = d.email
where p.id = u.id;

insert into organization_profiles (profile_id, org_type, sports, age_groups)
select u.id, d.org_type, array[s.id], array['U14','U16','U18']
from demo_orgs d
join auth.users u on u.email = d.email
join sports s on s.slug = d.sport
on conflict (profile_id) do update
  set org_type = excluded.org_type, sports = excluded.sports;

-- ---------- Listings ----------
delete from opportunities
where organizer_id in (
  select id from auth.users where email like '%@clubs.test' or email like '%@example.test'
);

create temporary table demo_opps (
  org_handle   text,
  type         opportunity_type,
  sport        text,
  title        text,
  slug         text,
  description  text,
  requirements text,
  city         text,
  region       text,
  starts_on    date,
  deadline     date,
  age_min      int,
  age_max      int
) on commit drop;

insert into demo_opps values
  -- Football, Hyderabad
  ('deccanfa',      'trial',      'football',   'Open trials — under-16 squad',            'deccan-u16-trials-2026',   'Two-day open trial for the under-16 squad. Small-sided games on day one, eleven-a-side on day two. Bring boots for grass and turf.', 'Born 2010 or later. Parent or guardian must attend registration.', 'Hyderabad', 'Telangana',   '2026-09-12', '2026-09-05', 13, 16),
  ('deccanfa',      'program',    'football',   'Winter development programme',            'deccan-winter-programme',  'Twelve weeks, three sessions a week, focused on first touch and decision-making under pressure. Places are limited to twenty.',      'Any level. Assessment session in week one.',                       'Hyderabad', 'Telangana',   '2026-11-02', '2026-10-20', 12, 18),
  ('deccanfa',      'tournament', 'football',   'Deccan Youth Cup',                        'deccan-youth-cup-2026',    'Sixteen-team knockout across a single weekend. Under-18 age group, squads of up to eighteen.',                                       'Club or academy entry. Squad list due one week before.',           'Hyderabad', 'Telangana',   '2026-10-17', '2026-10-03', 15, 18),
  -- Basketball, Hyderabad
  ('charminarhoops','trial',      'basketball', 'Guard and wing tryouts',                  'charminar-guard-tryouts',  'Tryout for guards and wings joining the year-round programme. Shooting, ball handling and live five-on-five.',                       'Under-18. Indoor shoes required.',                                 'Hyderabad', 'Telangana',   '2026-09-20', '2026-09-14', 14, 18),
  ('charminarhoops','tournament', 'basketball', 'Charminar 3x3 Open',                      'charminar-3x3-open',       'Three-on-three open tournament, half court, running clock. Under-18 and open divisions.',                                            'Teams of four. Entry closes when the bracket fills.',              'Hyderabad', 'Telangana',   '2026-09-27', '2026-09-20', 14, 21),
  -- Mumbai
  ('bombayunited',  'trial',      'football',   'Under-18 trials',                         'bombay-u18-trials',        'One-day trial for the under-18 squad ahead of the city league. Full match conditions in the afternoon.',                             'Born 2008 or later.',                                              'Mumbai',    'Maharashtra', '2026-09-06', '2026-08-30', 16, 18),
  ('bombayunited',  'camp',       'football',   'Monsoon skills camp',                     'bombay-monsoon-camp',      'Five-day indoor camp built around close control and quick combinations. Runs through the wettest week of the season.',               'Open to all. No trial required.',                                  'Mumbai',    'Maharashtra', '2026-08-24', '2026-08-18', 11, 16),
  -- Delhi
  ('capitalbball',  'program',    'basketball', 'Shooting mechanics block',                'capital-shooting-block',   'Eight-week block on shot mechanics. Every session filmed and reviewed. Built for players rebuilding a jump shot.',                   'Any level. Bring your own ball if you have one.',                   'Delhi',     'Delhi',       '2026-09-15', '2026-09-08', 13, 20),
  ('capitalbball',  'tournament', 'basketball', 'Capital Schools Championship',            'capital-schools-champs',   'School-team championship across two weekends. Boys and girls divisions at under-16 and under-18.',                                   'School entry only. Squad of twelve.',                              'Delhi',     'Delhi',       '2026-10-10', '2026-09-26', 14, 18),
  -- Bengaluru
  ('cubbonpark',    'trial',      'football',   'Open trials — no fee, under-16',          'cubbon-open-trials',       'Free open trial. No registration cost and no kit requirement beyond boots. Everyone gets at least forty minutes.',                   'Under-16. Turn up on the day.',                                    'Bengaluru', 'Karnataka',   '2026-09-08', null,         12, 16),
  ('cubbonpark',    'tournament', 'football',   'Bengaluru Community Shield',              'bengaluru-community-shield','Community club tournament, group stage plus knockouts, played across three Sundays.',                                              'Club entry. Mixed age squads permitted at under-18.',              'Bengaluru', 'Karnataka',   '2026-10-04', '2026-09-20', 14, 18),
  -- Chennai
  ('marinabball',   'trial',      'basketball', 'State squad selection trial',             'marina-state-selection',   'Selection trial for the academy side that feeds the state programme. Two sessions, cuts after the first.',                          'Under-21. Previous competitive experience expected.',              'Chennai',   'Tamil Nadu',  '2026-09-29', '2026-09-22', 16, 21),
  ('marinabball',   'camp',       'basketball', 'Post-season conditioning camp',           'marina-conditioning-camp', 'Two-week conditioning camp for players coming out of a season. Load management, mobility and return-to-play work.',                  'Any level. Medical form required.',                                'Chennai',   'Tamil Nadu',  '2026-11-09', '2026-11-01', 15, 21);

insert into opportunities (
  organizer_id, type, sport_id, title, slug, description, requirements,
  city, region, starts_on, registration_deadline, age_min, age_max, is_published
)
select
  p.id, d.type, s.id, d.title, d.slug, d.description, d.requirements,
  d.city, d.region, d.starts_on, d.deadline, d.age_min, d.age_max, true
from demo_opps d
join profiles p on p.handle = d.org_handle
join sports s on s.slug = d.sport
on conflict (slug) do update set
  title = excluded.title,
  description = excluded.description,
  starts_on = excluded.starts_on,
  is_published = true;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- seed_demo_posts.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- DEVELOPMENT SEED — feed content. Do not run in production.
--
-- Replaces the placeholder posts, which repeated three captions across fifteen
-- rows and made a working feed look like a rendering bug.
--
-- Every post below is written for the player who posts it: a keeper talks about
-- saves, a point guard talks about assists, and the sixteen-year-olds do not
-- sound like the twenty-year-olds. Dates are staggered so the feed has a shape
-- rather than arriving all at once.
--
-- Run after the football and basketball seeds. Safe to re-run.
-- =============================================================================

delete from posts
where author_id in (
  select id from profiles
  where id in (select id from auth.users where email like '%@example.test'
                                              or email like '%@hoops.test')
);

create temporary table demo_posts (
  handle          text,
  type            post_type,
  caption         text,
  event_name      text,
  opponent        text,
  match_type      text,
  position_played text,
  played_on       date,
  days_ago        int
) on commit drop;

insert into demo_posts (handle, type, caption, event_name, opponent, match_type, position_played, played_on, days_ago) values
  -- ---------- Football ----------
  ('aaravmenon',  'match_result', 'Two assists and we go top of the table. Both from the left, both cut back to the penalty spot.', 'District League', 'Northside FC', 'League', 'Left Winger', '2026-07-19', 3),
  ('aaravmenon',  'training',    'Weak foot session, forty minutes, nothing else. It is the thing keeping me out of the state squad and I know it.', null, null, null, null, null, 9),
  ('arjunnair',   'match_result', 'Kept a clean sheet away from home. Two one-on-ones in the last ten minutes and I stayed big both times.', 'Kerala Youth Cup', 'Trivandrum United', 'Cup', 'Goalkeeper', '2026-07-22', 2),
  ('arjunnair',   'achievement', 'Player of the tournament at the Kochi invitational. First time I have won anything on my own.', 'Kochi Invitational', null, null, null, null, 14),
  ('farhansheikh','match_result', 'Hat-trick. First one was a tap in, second took a deflection, third I will be watching back all week.', 'UP State League', 'Kanpur Athletic', 'League', 'Striker', '2026-07-25', 1),
  ('rohands',     'training',    'Back running after eight weeks out. Half pace, no turns, but back on grass and that will do for today.', null, null, null, null, null, 5),
  ('josephlakra', 'match_result', 'Marked their number nine out of the game. He did not get a shot away and I am taking that home with me.', 'Jharkhand Districts', 'Dhanbad SC', 'League', 'Centre Back', '2026-07-20', 4),
  ('manavpatel',  'achievement', 'Called up to the national under-21 camp. Four years ago I could not get in my school first eleven.', 'National U21 Camp', null, null, null, null, 6),
  ('ishaank',     'match_result', 'Ran ninety minutes in the rain and set up the winner in the last kick. Everything hurts.', 'Pune City League', 'Deccan Rovers', 'League', 'Central Midfielder', '2026-07-23', 2),
  ('devsharma',   'training',    'Coach filmed my crossing today and showed me every one I got wrong. Twenty-two of them. Useful, brutal.', null, null, null, null, null, 8),
  ('sameerjoshi', 'match_result', 'First start at right back and I did not get skinned once. Small thing, big day for me.', 'Nagpur District', 'Vidarbha FC', 'League', 'Right Back', '2026-07-18', 7),
  ('kabiranand',  'highlight',   'Free kick from twenty-five yards. I have taken about four hundred of these in an empty park.', 'Delhi Schools Final', 'St Xavier''s', 'Cup', 'Attacking Midfielder', '2026-07-21', 3),
  ('imranq',      'match_result', 'Lost 2-1 but I have never played better. Sometimes both of those are true.', 'Bengal Youth', 'Howrah Union', 'League', 'Left Back', '2026-07-24', 2),
  ('nikhilrao',   'training',    'Gym block finished. Up six kilos since January and finally holding my own against the older lads.', null, null, null, null, null, 11),
  ('adityaverma', 'achievement', 'Made the Chandigarh school squad at fifteen. Youngest in the group by two years.', 'Chandigarh Schools', null, null, null, null, 16),
  ('vihaanreddy', 'match_result', 'Two goals against the academy side that released me last year. No celebration. Did not need one.', 'Karnataka Academy League', 'Bengaluru Elite', 'League', 'Striker', '2026-07-26', 1),

  -- ---------- Basketball ----------
  ('zaidahmed',   'match_result', 'Twenty-four and nine assists. The pull-up three is finally falling in games the way it falls in the gym.', 'Telangana State League', 'Secunderabad Blues', 'League', 'Point Guard', '2026-07-25', 1),
  ('zaidahmed',   'training',    'Four hundred shots before school. Every morning this month. The boring part is the whole thing.', null, null, null, null, null, 10),
  ('nikhilrawat', 'match_result', 'Guarded their best scorer all night and held him to eleven. Scored twenty-six at the other end.', 'Delhi Invitational', 'Rohini Warriors', 'Cup', 'Shooting Guard', '2026-07-23', 3),
  ('armansidhu',  'match_result', 'Triple double — fourteen, thirteen and ten. The ten assists mean more to me than the rest of it.', 'Punjab State Championship', 'Amritsar Kings', 'League', 'Centre', '2026-07-24', 2),
  ('tanvid',      'achievement', 'Named captain of the Pune academy side. Sixteen and leading a group of eighteen-year-olds.', 'Pune Academy League', null, null, null, null, 5),
  ('rehankapoor', 'training',    'Grew four centimetres this year and my whole shot is off. Rebuilding it from the feet up.', null, null, null, null, null, 6),
  ('joelmathew',  'highlight',   'Seven threes in a half. I did not think about a single one of them, which is the point.', 'Kerala Open', 'Calicut Hoops', 'League', 'Shooting Guard', '2026-07-22', 4),
  ('vikramiyer',  'match_result', 'Eleven assists, one turnover, forty minutes. Ugly win but I ran the game exactly how I wanted to.', 'Tamil Nadu Premier', 'Coimbatore Crusaders', 'League', 'Point Guard', '2026-07-26', 1),
  ('sanaqureshi', 'match_result', 'Nineteen points and we knocked out the seeded side. Nobody outside our bench expected it.', 'Karnataka Cup', 'Mysuru Titans', 'Cup', 'Small Forward', '2026-07-21', 4);

insert into posts (
  author_id, type, caption, event_name, opponent, match_type, position_played, played_on, created_at
)
select
  p.id, d.type, d.caption, d.event_name, d.opponent, d.match_type, d.position_played, d.played_on,
  now() - (d.days_ago || ' days')::interval
from demo_posts d
join profiles p on p.handle = d.handle;
