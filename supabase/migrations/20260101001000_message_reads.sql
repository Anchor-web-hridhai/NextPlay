-- =============================================================================
-- Track which messages a person has actually read.
--
-- Moving Messages up beside the avatar only helps if the icon can say whether
-- anything is waiting, and until now nothing recorded that. Without this the
-- badge would either be absent or invented, and an invented badge is worse than
-- none — people learn to ignore a count that lies.
-- =============================================================================

alter table conversation_members
  add column if not exists last_read_at timestamptz;

comment on column conversation_members.last_read_at is
  'When this member last opened the thread. Null means never opened.';

-- Counting unread messages means reading rows across every thread you belong
-- to, which the client cannot express in one round trip. `auth.uid()` is taken
-- from the caller's own token rather than passed in, so this can only ever
-- count your own unread messages.
create or replace function public.unread_message_count()
returns integer
language sql
security invoker
set search_path = public
stable
as $$
  select coalesce(count(*), 0)::int
  from messages m
  join conversation_members cm
    on cm.conversation_id = m.conversation_id
   and cm.profile_id = auth.uid()
  where m.sender_id <> auth.uid()
    and m.created_at > coalesce(cm.last_read_at, '-infinity'::timestamptz);
$$;

grant execute on function public.unread_message_count() to authenticated;

-- Marking a thread read is a write to your own membership row and nothing else.
create or replace function public.mark_conversation_read(p_conversation uuid)
returns void
language sql
security invoker
set search_path = public
as $$
  update conversation_members
  set last_read_at = now()
  where conversation_id = p_conversation
    and profile_id = auth.uid();
$$;

grant execute on function public.mark_conversation_read(uuid) to authenticated;
