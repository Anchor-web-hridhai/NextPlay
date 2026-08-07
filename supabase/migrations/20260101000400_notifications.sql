-- =============================================================================
-- Notification triggers.
--
-- Notifications are written by the database rather than by application code, so
-- an event cannot be missed by a code path that forgot to fire one.
--
-- Every function is `security definer`: it writes a row belonging to the
-- recipient, which the actor's own policies would never allow.
--
-- The one rule worth reading twice is in `notify_on_shortlist_save`. A young
-- player is told that a verified club is interested; they are not told which
-- adult is watching them until that adult actually makes contact. Interest is
-- encouraging. A named stranger observing you is not.
-- =============================================================================

create or replace function public.notify(
  p_recipient uuid,
  p_kind text,
  p_payload jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into notifications (recipient_id, kind, payload)
  values (p_recipient, p_kind, coalesce(p_payload, '{}'::jsonb));
$$;

create or replace function public.actor_summary(p_profile uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.display_name,
    'handle', p.handle,
    'role', p.role
  )
  from profiles p
  where p.id = p_profile;
$$;

-- ---------- Follows ----------
create or replace function public.on_follow_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.followee_id, 'new_follower', public.actor_summary(new.follower_id));
  return new;
end;
$$;

create trigger follows_notify
  after insert on follows
  for each row execute function public.on_follow_created();

-- ---------- Likes ----------
create or replace function public.on_like_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid;
begin
  select author_id into v_author from posts where id = new.post_id;
  if v_author is not null and v_author <> new.profile_id then
    perform public.notify(
      v_author,
      'post_liked',
      public.actor_summary(new.profile_id) || jsonb_build_object('post_id', new.post_id)
    );
  end if;
  return new;
end;
$$;

create trigger post_likes_notify
  after insert on post_likes
  for each row execute function public.on_like_created();

-- ---------- Comments ----------
create or replace function public.on_comment_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid;
begin
  select author_id into v_author from posts where id = new.post_id;
  if v_author is not null and v_author <> new.author_id then
    perform public.notify(
      v_author,
      'post_commented',
      public.actor_summary(new.author_id) || jsonb_build_object('post_id', new.post_id)
    );
  end if;
  return new;
end;
$$;

create trigger comments_notify
  after insert on comments
  for each row execute function public.on_comment_created();

-- ---------- Messages ----------
create or replace function public.on_message_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(
    m.profile_id,
    'new_message',
    public.actor_summary(new.sender_id) || jsonb_build_object('conversation_id', new.conversation_id)
  )
  from conversation_members m
  where m.conversation_id = new.conversation_id
    and m.profile_id <> new.sender_id;
  return new;
end;
$$;

create trigger messages_notify
  after insert on messages
  for each row execute function public.on_message_created();

-- ---------- Applications ----------
create or replace function public.on_application_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_organizer uuid; v_title text;
begin
  select organizer_id, title into v_organizer, v_title
  from opportunities where id = new.opportunity_id;

  if v_organizer is not null then
    perform public.notify(
      v_organizer,
      'new_application',
      public.actor_summary(new.player_id)
        || jsonb_build_object('opportunity_id', new.opportunity_id, 'title', v_title)
    );
  end if;
  return new;
end;
$$;

create trigger applications_notify
  after insert on opportunity_applications
  for each row execute function public.on_application_created();

create or replace function public.on_application_status_changed()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_title text;
begin
  if new.status is distinct from old.status and new.status <> 'withdrawn' then
    select title into v_title from opportunities where id = new.opportunity_id;
    perform public.notify(
      new.player_id,
      'application_status',
      jsonb_build_object(
        'opportunity_id', new.opportunity_id,
        'title', v_title,
        'status', new.status
      )
    );
  end if;
  return new;
end;
$$;

create trigger applications_status_notify
  after update on opportunity_applications
  for each row execute function public.on_application_status_changed();

-- ---------- Shortlist saves ----------
create or replace function public.on_shortlist_save()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  select owner_id into v_owner from shortlists where id = new.shortlist_id;
  if v_owner is null or v_owner = new.player_id then
    return new;
  end if;

  if public.is_minor(new.player_id) then
    -- Anonymised: the player learns there is interest, not who is watching.
    perform public.notify(
      new.player_id,
      'profile_saved',
      jsonb_build_object('anonymous', true)
    );
  else
    perform public.notify(
      new.player_id,
      'profile_saved',
      public.actor_summary(v_owner) || jsonb_build_object('anonymous', false)
    );
  end if;

  return new;
end;
$$;

create trigger shortlist_players_notify
  after insert on shortlist_players
  for each row execute function public.on_shortlist_save();
