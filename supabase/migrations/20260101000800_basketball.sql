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
