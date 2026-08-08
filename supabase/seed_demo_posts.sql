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
