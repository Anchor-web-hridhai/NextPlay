-- =============================================================================
-- DEVELOPMENT SEED — bulk population. Do not run in production.
--
-- 200 players, 100 scouts, 60 organizations, and a listing spread wide enough
-- that every tab on the opportunities page has something in it. Every account
-- shares the password `nextplay-demo`.
--
-- Names are assembled from common Indian given and family names, so any
-- resemblance to a real person is coincidence rather than reference. Nobody
-- here exists.
--
-- Run after every migration. Safe to re-run: it clears its own accounts first.
-- =============================================================================

delete from auth.users where email like '%@bulk.test';

-- ---------- Name and place pools ----------
create temporary table pool_first (i int, name text) on commit drop;
insert into pool_first (i, name) values
 (0,'Aarav'),(1,'Vivaan'),(2,'Aditya'),(3,'Vihaan'),(4,'Arjun'),(5,'Sai'),(6,'Reyansh'),(7,'Ayaan'),
 (8,'Krishna'),(9,'Ishaan'),(10,'Rudra'),(11,'Kabir'),(12,'Anay'),(13,'Dhruv'),(14,'Kian'),(15,'Rohan'),
 (16,'Ananya'),(17,'Diya'),(18,'Aadhya'),(19,'Saanvi'),(20,'Myra'),(21,'Aarohi'),(22,'Anika'),(23,'Navya'),
 (24,'Riya'),(25,'Kiara'),(26,'Ira'),(27,'Tara'),(28,'Meera'),(29,'Sara'),(30,'Zoya'),(31,'Nitya'),
 (32,'Farhan'),(33,'Imran'),(34,'Zaid'),(35,'Rehan'),(36,'Bilal'),(37,'Amir'),(38,'Yusuf'),(39,'Hamza'),
 (40,'Joel'),(41,'Nithin'),(42,'Ashwin'),(43,'Karthik'),(44,'Manav'),(45,'Neel'),(46,'Rahul'),(47,'Varun'),
 (48,'Tanvi'),(49,'Sana');

create temporary table pool_last (i int, name text) on commit drop;
insert into pool_last (i, name) values
 (0,'Sharma'),(1,'Verma'),(2,'Patel'),(3,'Reddy'),(4,'Nair'),(5,'Menon'),(6,'Iyer'),(7,'Rao'),
 (8,'Kulkarni'),(9,'Joshi'),(10,'Desai'),(11,'Chauhan'),(12,'Sidhu'),(13,'Gill'),(14,'Bedi'),(15,'Kapoor'),
 (16,'Mehta'),(17,'Shah'),(18,'Bhatt'),(19,'Naidu'),(20,'Pillai'),(21,'Das'),(22,'Bose'),(23,'Ghosh'),
 (24,'Sheikh'),(25,'Qureshi'),(26,'Ansari'),(27,'Khan'),(28,'Mathew'),(29,'Thomas'),(30,'Jacob'),(31,'Fernandes'),
 (32,'Rawat'),(33,'Negi'),(34,'Bisht'),(35,'Yadav'),(36,'Mishra'),(37,'Tiwari'),(38,'Pandey'),(39,'Dubey');

create temporary table pool_place (i int, city text, region text) on commit drop;
insert into pool_place (i, city, region) values
 (0,'Mumbai','Maharashtra'),(1,'Delhi','Delhi'),(2,'Bengaluru','Karnataka'),(3,'Hyderabad','Telangana'),
 (4,'Chennai','Tamil Nadu'),(5,'Kolkata','West Bengal'),(6,'Pune','Maharashtra'),(7,'Ahmedabad','Gujarat'),
 (8,'Jaipur','Rajasthan'),(9,'Lucknow','Uttar Pradesh'),(10,'Kochi','Kerala'),(11,'Chandigarh','Chandigarh'),
 (12,'Bhopal','Madhya Pradesh'),(13,'Nagpur','Maharashtra'),(14,'Coimbatore','Tamil Nadu'),(15,'Ludhiana','Punjab'),
 (16,'Guwahati','Assam'),(17,'Bhubaneswar','Odisha'),(18,'Ranchi','Jharkhand'),(19,'Panaji','Goa'),
 (20,'Visakhapatnam','Andhra Pradesh'),(21,'Indore','Madhya Pradesh'),(22,'Patna','Bihar'),(23,'Dehradun','Uttarakhand'),
 (24,'Mysuru','Karnataka'),(25,'Madurai','Tamil Nadu'),(26,'Amritsar','Punjab'),(27,'Srinagar','Jammu and Kashmir'),
 (28,'Shillong','Meghalaya'),(29,'Imphal','Manipur');

-- =============================================================================
-- 200 PLAYERS
-- =============================================================================
create temporary table bulk_players as
select
  n as idx,
  'player' || n || '@bulk.test' as email,
  (select name from pool_first where i = n % 50) || ' ' ||
  (select name from pool_last  where i = (n * 7 + 3) % 40) as display_name,
  lower(
    (select name from pool_first where i = n % 50) ||
    (select name from pool_last  where i = (n * 7 + 3) % 40)
  ) || n as handle,
  -- Ages 13 to 22, weighted toward the age band the product is actually for.
  (current_date - ((13 + (n * 13) % 10) * 365 + (n * 29) % 365) * interval '1 day')::date as dob,
  (select city   from pool_place where i = (n * 11) % 30) as city,
  (select region from pool_place where i = (n * 11) % 30) as region,
  case when n % 3 = 0 then 'basketball' else 'football' end as sport,
  (array['school','grassroots','academy','club','district','state','national'])[1 + (n * 17) % 7] as level,
  (array['left','right','both'])[1 + (n * 5) % 3] as foot,
  158 + (n * 19) % 40 as height_cm,
  (array['Lionel Messi','Cristiano Ronaldo','Sunil Chhetri','Kylian Mbappe','Virgil van Dijk',
         'Stephen Curry','LeBron James','Nikola Jokic','Sania Mirza','Maya Moore',
         'Bhaichung Bhutia','Kobe Bryant','Luka Doncic','Alisson Becker','Sabrina Ionescu'])[1 + (n * 3) % 15] as idol
from generate_series(1, 200) as n;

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
  b.email, crypt('nextplay-demo', gen_salt('bf')),
  now(), now() - (b.idx || ' hours')::interval, now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('role','player','display_name',b.display_name,'handle',b.handle),
  '', '', '', '', '', '', '', ''
from bulk_players b;

update profiles p set
  city = b.city, region = b.region, date_of_birth = b.dob,
  onboarding_completed_at = now()
from bulk_players b
join auth.users u on u.email = b.email
where p.id = u.id;

insert into player_profiles (
  profile_id, sport_id, primary_position_id, level, preferred_foot, height_cm, summary, idol
)
select
  u.id, s.id,
  (select pos.id from positions pos
    where pos.sport_id = s.id
    order by ((b.idx * 13) % 100) + pos.sort_order
    limit 1),
  b.level, b.foot, b.height_cm,
  'Plays ' || b.sport || ' in ' || b.city || '. Currently at ' || b.level || ' level.',
  b.idol
from bulk_players b
join auth.users u on u.email = b.email
join sports s on s.slug = b.sport
on conflict (profile_id) do nothing;

-- Season stats, shaped per sport so the numbers are plausible for the code that
-- renders them (percentages stay under 100, per-game figures stay small).
insert into player_stats (player_id, stat_definition_id, value, season, source)
select u.id, sd.id,
  case sd.key
    when 'matches'         then 8 + (b.idx * 7) % 25
    when 'games'           then 8 + (b.idx * 7) % 25
    when 'minutes'         then 400 + (b.idx * 37) % 1800
    when 'goals'           then (b.idx * 5) % 22
    when 'assists'         then case when b.sport = 'basketball' then round(((b.idx * 3) % 90) / 10.0, 1) else (b.idx * 3) % 15 end
    when 'clean_sheets'    then (b.idx * 2) % 9
    when 'saves'           then (b.idx * 11) % 60
    when 'pass_accuracy'   then 62 + (b.idx * 13) % 30
    when 'yellow_cards'    then (b.idx * 3) % 8
    when 'points_per_game' then round((6 + (b.idx * 17) % 180) / 10.0, 1)
    when 'rebounds'        then round((10 + (b.idx * 11) % 110) / 10.0, 1)
    when 'steals'          then round(((b.idx * 7) % 35) / 10.0, 1)
    when 'blocks'          then round(((b.idx * 5) % 28) / 10.0, 1)
    when 'field_goal_pct'  then 36 + (b.idx * 7) % 25
    when 'three_point_pct' then 24 + (b.idx * 11) % 22
    when 'free_throw_pct'  then 55 + (b.idx * 13) % 35
    else 0
  end,
  '2025-26', 'self_reported'
from bulk_players b
join auth.users u on u.email = b.email
join sports s on s.slug = b.sport
join stat_definitions sd on sd.sport_id = s.id
where sd.key <> 'red_cards'
on conflict (player_id, stat_definition_id, season) do nothing;

-- Roughly a fifth carry an approved identity verification, so the VERIFIED tag
-- is meaningful rather than universal.
insert into verifications (subject_profile_id, type, status, evidence_url, reviewed_at)
select u.id, 'identity', 'approved', 'https://example.test/evidence', now()
from bulk_players b
join auth.users u on u.email = b.email
where b.idx % 5 = 0;

-- =============================================================================
-- 100 SCOUTS
-- =============================================================================
create temporary table bulk_scouts as
select
  n as idx,
  'scout' || n || '@bulk.test' as email,
  (select name from pool_first where i = (n * 3) % 50) || ' ' ||
  (select name from pool_last  where i = (n * 5 + 11) % 40) as display_name,
  'scout' || lower((select name from pool_last where i = (n * 5 + 11) % 40)) || n as handle,
  (select city   from pool_place where i = (n * 7) % 30) as city,
  (select region from pool_place where i = (n * 7) % 30) as region,
  (array['Talent Identification Lead','Regional Scout','Head of Recruitment','Academy Scout',
         'Youth Scout','Chief Scout','Recruitment Analyst'])[1 + (n * 3) % 7] as role_title,
  (select city from pool_place where i = (n * 7) % 30) || ' ' ||
  (array['Football Club','Sports Group','Athletic Union','Talent Network','Sporting Club',
         'Academy Trust'])[1 + (n * 5) % 6] as org_name,
  2 + (n * 7) % 22 as years_exp,
  case when n % 3 = 0 then 'basketball' else 'football' end as sport
from generate_series(1, 100) as n;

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
  b.email, crypt('nextplay-demo', gen_salt('bf')),
  now(), now() - (b.idx || ' hours')::interval, now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('role','scout','display_name',b.display_name,'handle',b.handle),
  '', '', '', '', '', '', '', ''
from bulk_scouts b;

update profiles p set
  city = b.city, region = b.region,
  bio = b.role_title || ' at ' || b.org_name || '. ' || b.years_exp || ' years in youth recruitment.',
  onboarding_completed_at = now()
from bulk_scouts b
join auth.users u on u.email = b.email
where p.id = u.id;

insert into scout_profiles (profile_id, organization_name, role_title, years_experience, sports)
select u.id, b.org_name, b.role_title, b.years_exp, array[s.id]
from bulk_scouts b
join auth.users u on u.email = b.email
join sports s on s.slug = b.sport
on conflict (profile_id) do nothing;

-- Most scouts are verified. Contacting an under-18 requires it, so a directory
-- where hardly anyone is approved would misrepresent how the product works.
insert into verifications (subject_profile_id, type, status, evidence_url, reviewed_at)
select u.id, 'scout', 'approved', 'https://example.test/evidence', now()
from bulk_scouts b
join auth.users u on u.email = b.email
where b.idx % 4 <> 0;

insert into verifications (subject_profile_id, type, status, evidence_url, reviewed_at)
select u.id, 'identity', 'approved', 'https://example.test/evidence', now()
from bulk_scouts b
join auth.users u on u.email = b.email
where b.idx % 3 = 0;

-- =============================================================================
-- 60 ORGANIZATIONS
-- =============================================================================
create temporary table bulk_orgs as
select
  n as idx,
  'org' || n || '@bulk.test' as email,
  (select city from pool_place where i = (n * 13) % 30) || ' ' ||
  (array['United','Rovers','Athletic','Sporting','Warriors','Titans','Strikers','Rangers',
         'Dynamos','Wanderers'])[1 + (n * 3) % 10] || ' ' ||
  (case when n % 2 = 0 then 'Academy' else 'Club' end) as display_name,
  'club' || n || lower((array['united','rovers','athletic','sporting','warriors','titans',
         'strikers','rangers','dynamos','wanderers'])[1 + (n * 3) % 10]) as handle,
  (select city   from pool_place where i = (n * 13) % 30) as city,
  (select region from pool_place where i = (n * 13) % 30) as region,
  case when n % 2 = 0 then 'academy' else 'club' end as org_type,
  case when n % 3 = 0 then 'basketball' else 'football' end as sport
from generate_series(1, 60) as n;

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
  b.email, crypt('nextplay-demo', gen_salt('bf')),
  now(), now() - (b.idx || ' hours')::interval, now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('role','organization','display_name',b.display_name,'handle',b.handle),
  '', '', '', '', '', '', '', ''
from bulk_orgs b;

update profiles p set
  city = b.city, region = b.region,
  bio = b.org_type || ' in ' || b.city || ' running youth ' || b.sport || ' from under-12 upward.',
  onboarding_completed_at = now()
from bulk_orgs b
join auth.users u on u.email = b.email
where p.id = u.id;

insert into organization_profiles (profile_id, org_type, sports, age_groups, facilities, contact_email)
select u.id, b.org_type, array[s.id],
  array['U12','U14','U16','U18'],
  -- A CASE rather than an array of arrays: subscripting a 2-D array in Postgres
  -- addresses a single element, not a row, so `arr[n]` would not return a list.
  case b.idx % 4
    when 0 then array['Full-size pitch','Floodlights']
    when 1 then array['Gym','Physio']
    when 2 then array['Indoor court','Video room']
    else        array['Residential','Gym']
  end,
  b.email
from bulk_orgs b
join auth.users u on u.email = b.email
join sports s on s.slug = b.sport
on conflict (profile_id) do nothing;

insert into verifications (subject_profile_id, type, status, evidence_url, reviewed_at)
select u.id, 'organization', 'approved', 'https://example.test/evidence', now()
from bulk_orgs b
join auth.users u on u.email = b.email
where b.idx % 3 <> 0;

-- =============================================================================
-- LISTINGS
--
-- Two per organization — a trial and one of camp or programme — plus twenty
-- separately named tournaments. The tournaments are listed on their own rather
-- than generated per club because sixty listings all called "Invitational"
-- would read as a rendering fault rather than a calendar.
-- =============================================================================
insert into opportunities (
  organizer_id, type, sport_id, title, slug, description, requirements,
  city, region, starts_on, registration_deadline, age_min, age_max, is_published
)
select
  u.id,
  v.type::opportunity_type,
  s.id,
  v.title || ' — ' || b.display_name,
  v.slug_prefix || '-' || b.handle,
  v.body,
  'Open to registered players in the age band. Bring your own kit.',
  b.city, b.region,
  (current_date + ((b.idx * 3) % 90 + v.day_offset) * interval '1 day')::date,
  (current_date + ((b.idx * 3) % 90 + v.day_offset - 7) * interval '1 day')::date,
  v.age_min, v.age_max,
  true
from bulk_orgs b
join auth.users u on u.email = b.email
join sports s on s.slug = b.sport
join lateral (values
  ('trial', 'Open trials',           'trials', 14, 'Open trial day. Small-sided games in the morning, full match conditions after lunch. Everyone gets meaningful minutes.', 13, 18),
  ('camp',  'Pre-season skills camp','camp',   21, 'Five-day camp focused on technique and decision-making, run by coaching staff from the senior programme.', 11, 17)
) as v(type, title, slug_prefix, day_offset, body, age_min, age_max) on true
on conflict (slug) do nothing;

-- ---------- 20 named tournaments ----------
create temporary table bulk_tournaments (
  n int, title text, slug text, city text, region text, sport text,
  age_min int, age_max int, day_offset int, body text
) on commit drop;

insert into bulk_tournaments values
 (1, 'Mumbai Monsoon Cup',              'mumbai-monsoon-cup',        'Mumbai','Maharashtra','football',14,17,18,'Sixteen teams over one weekend, played through whatever the weather does. Group stage into straight knockouts.'),
 (2, 'Delhi Winter Shield',             'delhi-winter-shield',       'Delhi','Delhi','football',15,18,44,'The capital''s biggest youth knockout. Thirty-two clubs, three weekends, one trophy.'),
 (3, 'Bengaluru Garden City Invitational','bengaluru-garden-city',   'Bengaluru','Karnataka','football',13,16,26,'Invitational for academy sides across the south. Two groups of six.'),
 (4, 'Hyderabad Charminar Classic',     'hyderabad-charminar-classic','Hyderabad','Telangana','basketball',14,18,33,'Three-day basketball classic. Boys and girls divisions, running clock, full-court.'),
 (5, 'Chennai Coastal Cup',             'chennai-coastal-cup',       'Chennai','Tamil Nadu','football',14,18,51,'Coastal clubs only. A tournament with a long memory and a longer rivalry list.'),
 (6, 'Kolkata Maidan Trophy',           'kolkata-maidan-trophy',     'Kolkata','West Bengal','football',15,19,39,'Played on the Maidan, as it has been for decades. Entry is by invitation and by reputation.'),
 (7, 'Pune Deccan Plate',               'pune-deccan-plate',         'Pune','Maharashtra','basketball',13,17,29,'Half-court and full-court divisions across a single Saturday.'),
 (8, 'Kochi Backwater Championship',    'kochi-backwater-champs',    'Kochi','Kerala','football',12,16,47,'Under-16 championship drawing sides from across Kerala.'),
 (9, 'Jaipur Pink City Open',           'jaipur-pink-city-open',     'Jaipur','Rajasthan','basketball',15,20,36,'Open division tournament with a strong record of state selections coming out of it.'),
 (10,'Ahmedabad Sabarmati Series',      'ahmedabad-sabarmati-series','Ahmedabad','Gujarat','football',14,18,55,'League format across four weekends rather than a knockout. Every side plays six.'),
 (11,'Chandigarh Northern Cup',         'chandigarh-northern-cup',   'Chandigarh','Chandigarh','football',13,17,24,'Northern regional cup. Historically where Punjab academies find their intake.'),
 (12,'Guwahati Brahmaputra Trophy',     'guwahati-brahmaputra',      'Guwahati','Assam','football',14,18,61,'The northeast''s flagship youth tournament. Travel support offered to qualifying sides.'),
 (13,'Lucknow Awadh Invitational',      'lucknow-awadh-invitational','Lucknow','Uttar Pradesh','basketball',14,18,42,'Invitational running two age groups over three days.'),
 (14,'Goa Coastal Sevens',              'goa-coastal-sevens',        'Panaji','Goa','football',12,15,31,'Seven-a-side across the beaches. Smaller pitches, far more touches.'),
 (15,'Bhubaneswar Kalinga Cup',         'bhubaneswar-kalinga-cup',   'Bhubaneswar','Odisha','football',15,18,58,'State-level cup played at the Kalinga complex.'),
 (16,'Ranchi Jharkhand Open',           'ranchi-jharkhand-open',     'Ranchi','Jharkhand','basketball',13,17,27,'Open tournament with a track record of finding players nobody had scouted.'),
 (17,'Indore Malwa Challenge',          'indore-malwa-challenge',    'Indore','Madhya Pradesh','football',14,17,49,'Central India challenge cup. Group stage guarantees three matches.'),
 (18,'Amritsar Golden Shield',          'amritsar-golden-shield',    'Amritsar','Punjab','football',16,21,64,'Senior youth shield for the eighteen-to-twenty-one band.'),
 (19,'Visakhapatnam Port City Classic', 'vizag-port-city-classic',   'Visakhapatnam','Andhra Pradesh','basketball',14,19,35,'Coastal classic, indoor courts, two divisions.'),
 (20,'Shillong Hill Cup',               'shillong-hill-cup',         'Shillong','Meghalaya','football',13,17,53,'Played at altitude, which every visiting side underestimates exactly once.');

insert into opportunities (
  organizer_id, type, sport_id, title, slug, description, requirements,
  city, region, starts_on, registration_deadline, age_min, age_max, is_published
)
select
  -- Hosted by an organization in the same city where one exists, otherwise by
  -- any club, so every tournament has a real organiser to click through to.
  coalesce(
    (select p.id from profiles p
      join organization_profiles op on op.profile_id = p.id
      where p.city = t.city limit 1),
    (select p.id from profiles p
      join organization_profiles op on op.profile_id = p.id
      limit 1)
  ),
  'tournament', s.id, t.title, t.slug, t.body,
  'Club or academy entry. Squad list due one week before the first fixture.',
  t.city, t.region,
  (current_date + t.day_offset * interval '1 day')::date,
  (current_date + (t.day_offset - 10) * interval '1 day')::date,
  t.age_min, t.age_max, true
from bulk_tournaments t
join sports s on s.slug = t.sport
on conflict (slug) do nothing;

-- =============================================================================
-- POSTS
--
-- Sixty captions, each written once. The generator that shipped here first
-- picked from a pool of twelve sentences by `idx % 12`, which meant a hundred
-- posting players produced the same handful of lines fifteen and seventeen
-- times over — the exact bug the earlier feed seed had already been caught
-- making once. Fixing it the same way: enough distinct hand-written lines
-- that every post is unique by construction, not by chance of the modulo.
--
-- `bulk_post_text.slot` is assigned 1..60 with no wraparound, and exactly
-- sixty players are joined against it one-to-one, so there is no arithmetic
-- here that could repeat a line — only as many posting players as templates.
-- =============================================================================
create temporary table bulk_post_text (
  slot int, kind post_type, caption text, has_match boolean
) on commit drop;

insert into bulk_post_text values
  (1,  'match_result', 'Full ninety and we held on. Legs have gone but the clean sheet is worth it.', true),
  (2,  'match_result', 'Two in the second half after being nowhere in the first. Coach will ask what changed and I do not fully know.', true),
  (3,  'match_result', 'Lost 2-1 but I have never played better. Sometimes both of those are true at once.', true),
  (4,  'match_result', 'Scored, assisted, and gave the ball away for their equaliser. A complete performance in every direction.', true),
  (5,  'match_result', 'Man of the match in a game we should have won by more. Taking the trophy, leaving the frustration.', true),
  (6,  'match_result', 'First start of the season and I did not want to come off. Seventy minutes felt like ten.', true),
  (7,  'match_result', 'Kept us in it with three saves in the last ten minutes. The stat sheet will not show the one before kick-off nerves.', true),
  (8,  'match_result', 'We were down to ten men for half an hour and still found a winner. That is a squad, not a team.', true),
  (9,  'match_result', 'Missed a penalty, scored the rebound. Football does not let you feel one thing for very long.', true),
  (10, 'match_result', 'Twenty-eight minutes off the bench and I did not stop running once. Making the case with legs, not words.', true),
  (11, 'match_result', 'Derby day, and we came from behind twice. My voice is gone and it was worth every bit of it.', true),
  (12, 'match_result', 'Nutmegged their captain in the tunnel line-up before kick-off. Small victories count too.', true),
  (13, 'match_result', 'Away end, pouring rain, three points. Nobody will remember the conditions, only the scoreline.', true),
  (14, 'match_result', 'Marked their top scorer out of the game entirely. He did not get a single shot away.', true),
  (15, 'match_result', 'First clean sheet since August. The back four finally looks like it has played together before.', true),
  (16, 'match_result', 'Scored with my weak foot for the first time in a competitive match. A month of ugly practice paying off.', true),
  (17, 'match_result', 'Substituted at half-time and it was the right call. Sometimes the honest post is the short one.', true),
  (18, 'match_result', 'We were the better side and still lost. Writing this down so future me remembers the performance, not just the score.', true),
  (19, 'match_result', 'Set up both goals from a corner routine we have drilled for three weeks. Worth every repetitive minute.', true),
  (20, 'match_result', 'Extra time winner in the last minute of the additional five. My legs found something I did not know was there.', true),
  (21, 'match_result', 'Twenty-four points and nine assists. The pull-up three is finally landing in games the way it does in the gym.', true),
  (22, 'match_result', 'Guarded their best scorer for thirty-two minutes and held him to eleven. Scored twenty-six of my own at the other end.', true),
  (23, 'match_result', 'Triple double. Fourteen points, thirteen rebounds, ten assists. The ten assists mean more to me than the rest combined.', true),
  (24, 'match_result', 'Eleven assists, one turnover, forty minutes. Ugly win, exactly the game I wanted to run.', true),
  (25, 'match_result', 'Nineteen points and we knocked out the seeded side. Nobody outside our own bench expected it.', true),
  (26, 'match_result', 'Fouled out with four minutes left in a game we needed. Learning the hard way what discipline costs.', true),
  (27, 'match_result', 'Hit the go-ahead free throws with the gym silent. That is the moment I keep coming back for.', true),
  (28, 'match_result', 'Seven threes in a single half. I stopped thinking about any of them, which is exactly the point.', true),
  (29, 'match_result', 'Boxed out on every single possession in the fourth quarter. Nobody claps for it and it won us the game.', true),
  (30, 'match_result', 'First varsity start and I fouled out in eleven minutes. Plenty to learn, glad I got the chance to learn it live.', true),
  (31, 'training',     'Extra session after training. The weak foot is still the weak foot, but it is getting less bad.', false),
  (32, 'training',     'Coach filmed my first touch today and it was not comfortable viewing back. Necessary, not enjoyable.', false),
  (33, 'training',     'Back on the pitch after three weeks out. Half pace, no turns, but back on grass and that will do for today.', false),
  (34, 'training',     'Four hundred shots before school this morning. Every day this month. The boring part is the whole point.', false),
  (35, 'training',     'Strength block wrapped up today. Squatting more than I have all year and it is finally showing up in duels.', false),
  (36, 'training',     'Grew four centimetres this year and my whole shot fell apart. Rebuilding it from the feet up.', false),
  (37, 'training',     'Sprint testing today. Slower than last month and I know exactly why — too many missed sessions.', false),
  (38, 'training',     'Two hours of finishing reps and I still fluffed the easiest chance in the practice match after. Football humbles you on schedule.', false),
  (39, 'training',     'First session back from a hamstring strain. Jogging pace only, and it felt like the best run of my life.', false),
  (40, 'training',     'Video review with the whole squad today. Watching yourself lose the ball twelve times is not fun but it is useful.', false),
  (41, 'training',     'Worked on my off-hand dribbling for an hour straight. It still looks like somebody else is controlling the ball.', false),
  (42, 'training',     'Recovery day. Foam roller, pool session, and actually resting for once instead of sneaking in extra shots.', false),
  (43, 'training',     'New position in training this week — right back instead of centre mid. Different game, same ball.', false),
  (44, 'training',     'Ran the fitness test twice because I did not believe the first number. It was correct both times.', false),
  (45, 'training',     'Free throw routine, two hundred reps, same rhythm every time. Boring is the whole strategy.', false),
  (46, 'highlight',    'Free kick from twenty-five yards that I have taken about four hundred times in an empty park. Finally one that counted.', true),
  (47, 'highlight',    'Nutmeg into a first-time finish. Two seconds of the whole match and it is the only part anyone will remember.', true),
  (48, 'highlight',    'Step-back three at the buzzer to send it to overtime. My hands were shaking before it even left them.', true),
  (49, 'highlight',    'Chipped the keeper from the edge of the box on the volley. Did not think about it, just hit it.', true),
  (50, 'highlight',    'Alley-oop finish off a fast break. Two years of practising the timing for one clip that lasted three seconds.', true),
  (51, 'highlight',    'Long diagonal switch that put the winger through one-on-one. The pass nobody notices before the goal everyone does.', true),
  (52, 'highlight',    'Blocked a shot at the rim and started the break myself for the score at the other end. That is the whole game in one clip.', true),
  (53, 'highlight',    'Bicycle kick clearance off the line. Not pretty, definitely not planned, absolutely necessary.', true),
  (54, 'achievement',  'Called up to the national under-21 camp. Four years ago I could not get into my school first eleven.', false),
  (55, 'achievement',  'Player of the tournament at the regional invitational. First thing I have won entirely on my own.', false),
  (56, 'achievement',  'Made the state squad selection trial cut. Two hundred players started, twenty-two of us are left.', false),
  (57, 'achievement',  'Named captain of the academy side. Sixteen years old and leading players two years older than me.', false),
  (58, 'achievement',  'Selected for the district squad. A long way from where I actually started playing this game.', false),
  (59, 'achievement',  'Signed with an academy after eight months of trials. Every rejection before this one finally makes sense.', false),
  (60, 'achievement',  'Broke the club record for assists in a season, and there are still four matches left to add to it.', false);

with sixty_posters as (
  select b.*, row_number() over (order by b.idx) as slot
  from bulk_players b
  where b.idx <= 120 and b.idx % 2 = 0
)
insert into posts (
  author_id, type, caption, event_name, opponent, match_type, position_played, played_on, created_at
)
select
  u.id,
  t.kind,
  t.caption,
  case when t.has_match then p.city || ' League' else null end,
  case when t.has_match then (select city from pool_place where i = (p.idx * 19) % 30) || ' FC' else null end,
  case when t.has_match then 'League' else null end,
  null,
  case when t.has_match then (current_date - ((p.idx * 7) % 40) * interval '1 day')::date else null end,
  now() - ((p.idx * 5) % 240 || ' hours')::interval
from sixty_posters p
join bulk_post_text t on t.slot = p.slot
join auth.users u on u.email = p.email;
