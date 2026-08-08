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
