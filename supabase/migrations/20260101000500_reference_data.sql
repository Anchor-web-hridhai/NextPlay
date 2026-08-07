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
