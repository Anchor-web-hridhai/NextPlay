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
