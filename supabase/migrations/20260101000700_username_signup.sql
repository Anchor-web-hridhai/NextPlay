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
