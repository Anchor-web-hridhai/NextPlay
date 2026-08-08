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
