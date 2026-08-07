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
