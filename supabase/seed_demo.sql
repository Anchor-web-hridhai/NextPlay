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
