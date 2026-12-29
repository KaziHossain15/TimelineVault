-- 002: row-level security for partners, photos, notes. Run after 001. Safe to re-run.

alter table public.partners enable row level security;
alter table public.photos enable row level security;
alter table public.notes enable row level security;

revoke all on public.partners, public.photos, public.notes from anon;

-- partners: readable by partners, never writable from the client.
drop policy if exists "partners_select" on public.partners;
create policy "partners_select"
on public.partners
for select
to authenticated
using (public.is_partner());

-- photos
drop policy if exists "photos_select" on public.photos;
create policy "photos_select"
on public.photos
for select
to authenticated
using (public.is_partner());

drop policy if exists "photos_insert" on public.photos;
create policy "photos_insert"
on public.photos
for insert
to authenticated
with check (public.is_partner() and uploaded_by = auth.uid());

drop policy if exists "photos_update" on public.photos;
create policy "photos_update"
on public.photos
for update
to authenticated
using (public.is_partner())
with check (public.is_partner());

drop policy if exists "photos_delete" on public.photos;
create policy "photos_delete"
on public.photos
for delete
to authenticated
using (public.is_partner());

-- notes
drop policy if exists "notes_select" on public.notes;
create policy "notes_select"
on public.notes
for select
to authenticated
using (public.is_partner());

drop policy if exists "notes_insert" on public.notes;
create policy "notes_insert"
on public.notes
for insert
to authenticated
with check (public.is_partner() and author_id = auth.uid());

drop policy if exists "notes_update" on public.notes;
create policy "notes_update"
on public.notes
for update
to authenticated
using (public.is_partner())
with check (public.is_partner());

drop policy if exists "notes_delete" on public.notes;
create policy "notes_delete"
on public.notes
for delete
to authenticated
using (public.is_partner());
