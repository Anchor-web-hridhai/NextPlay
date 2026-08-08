-- =============================================================================
-- DEVELOPMENT CONVENIENCE — auto-confirm new accounts.
--
-- !!  This disables email verification for the whole project.  !!
--
-- With it in place anyone can sign up using an address they do not control, and
-- the address on an account proves nothing about who owns it. That is an
-- acceptable trade for a demo where the point is to see the product, and it is
-- not acceptable for anything with real players on it.
--
-- To undo, drop the trigger:
--
--     drop trigger if exists auto_confirm_email on auth.users;
--
-- and turn "Confirm email" back on under Authentication → Providers → Email.
--
-- Why a trigger rather than the dashboard setting: the setting lives in GoTrue's
-- own config, which is not reachable from SQL. Confirming the row on the way in
-- gets to the same place — the account is usable immediately — and it travels
-- with the migrations rather than being a click somebody has to remember.
-- =============================================================================

create or replace function public.auto_confirm_email()
returns trigger
language plpgsql
security definer
set search_path = auth, public
as $$
begin
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;

  -- GoTrue scans these into non-nullable strings. A null here makes every
  -- subsequent login fail with an error that says nothing about the cause.
  new.confirmation_token          := coalesce(new.confirmation_token, '');
  new.recovery_token              := coalesce(new.recovery_token, '');
  new.email_change                := coalesce(new.email_change, '');
  new.email_change_token_new      := coalesce(new.email_change_token_new, '');
  new.email_change_token_current  := coalesce(new.email_change_token_current, '');
  new.phone_change                := coalesce(new.phone_change, '');
  new.phone_change_token          := coalesce(new.phone_change_token, '');
  new.reauthentication_token      := coalesce(new.reauthentication_token, '');

  return new;
end;
$$;

drop trigger if exists auto_confirm_email on auth.users;

create trigger auto_confirm_email
  before insert on auth.users
  for each row execute function public.auto_confirm_email();

-- Anyone already stuck unconfirmed can get in now.
update auth.users
set email_confirmed_at = now()
where email_confirmed_at is null;
