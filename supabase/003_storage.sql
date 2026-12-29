-- 003: private `timeline` bucket and its storage policies. Run after 001. Safe to re-run.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('timeline', 'timeline', false, 10485760, array['image/jpeg'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "timeline_select" on storage.objects;
create policy "timeline_select"
on storage.objects
for select
to authenticated
using (bucket_id = 'timeline' and public.is_partner());

drop policy if exists "timeline_insert" on storage.objects;
create policy "timeline_insert"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'timeline' and public.is_partner());

drop policy if exists "timeline_update" on storage.objects;
create policy "timeline_update"
on storage.objects
for update
to authenticated
using (bucket_id = 'timeline' and public.is_partner())
with check (bucket_id = 'timeline' and public.is_partner());

drop policy if exists "timeline_delete" on storage.objects;
create policy "timeline_delete"
on storage.objects
for delete
to authenticated
using (bucket_id = 'timeline' and public.is_partner());
