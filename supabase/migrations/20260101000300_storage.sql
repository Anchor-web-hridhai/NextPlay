-- =============================================================================
-- Media storage.
--
-- One public bucket. Objects are keyed `<profile-id>/<uuid>.<ext>` and the
-- write policies key off that first path segment, so a user can only add to and
-- remove from their own prefix. Reads are public because highlights are the
-- point — a scout should not need an account to open a shared Sports ID.
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

create policy "media is publicly readable"
  on storage.objects for select
  using (bucket_id = 'media');

create policy "users write their own media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users replace their own media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users delete their own media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
