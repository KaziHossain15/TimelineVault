# DATABASE.md

Database and storage specification for the Valentine photo vault PWA using Supabase Auth, Postgres, and private Storage. The SQL lives in `supabase/` as numbered files that are pasted into the Supabase dashboard SQL editor in order. Committed SQL never contains real UUIDs or emails.

## 1. Tables

### `public.partners`
- `user_id` (`uuid`, PK, FK -> `auth.users.id` `ON DELETE CASCADE`)
- `display_name` (`text`, not null)

Rows are inserted by hand in the dashboard (see `supabase/seed_partners.example.sql`). Clients can read it but never write to it.

### `public.photos`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `storage_path` (`text`, not null, unique) — object key in the private `timeline` bucket
- `captured_at` (`timestamptz`, not null) — EXIF capture time (with `OffsetTimeOriginal`, else the uploader’s browser time zone) or user-selected override
- `location_label` (`text`, nullable) — optional place label
- `uploaded_by` (`uuid`, not null, FK -> `auth.users.id`)
- `is_milestone` (`boolean`, not null, default `false`) — no UI yet
- `rotation` (`smallint`, not null, default `0`) — display orientation: `0`, `90`, `180`, or `270`
- `created_at` (`timestamptz`, not null, default `now()`)

### `public.notes`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `photo_id` (`uuid`, not null, FK -> `public.photos.id` `ON DELETE CASCADE`)
- `author_id` (`uuid`, not null, FK -> `auth.users.id`) — original writer, never changes
- `content` (`text`, not null)
- `created_at` (`timestamptz`, not null, default `now()`)
- `updated_at` (`timestamptz`, nullable) — set by trigger on edit
- `updated_by` (`uuid`, nullable, FK -> `auth.users.id`) — last editor, set by trigger on edit

## 2. Indexes
- `photos_captured_at_idx` on `public.photos (captured_at DESC, id DESC)` — newest-first keyset pagination
- `notes_photo_id_created_at_idx` on `public.notes (photo_id, created_at ASC)`

## 3. Partner Check & Row-Level Security (RLS)
Every policy calls `public.is_partner()` instead of listing UUIDs. Public signups must remain disabled in Supabase Auth.

```sql
create or replace function public.is_partner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.partners where user_id = auth.uid());
$$;
```

Policies (see `supabase/002_policies.sql`):
- `partners`: `select` for partners only; no insert/update/delete policies.
- `photos`: `select`, `update`, `delete` when `is_partner()`; `insert` requires `is_partner() and uploaded_by = auth.uid()`.
- `notes`: `select`, `update`, `delete` when `is_partner()`; `insert` requires `is_partner() and author_id = auth.uid()`. Either partner may edit any note.
- A `before update` trigger on `notes` sets `updated_at = now()`, `updated_by = auth.uid()`, and keeps `author_id`, `photo_id`, and `created_at` unchanged.

## 4. Private Storage Bucket (`timeline`)
- Bucket visibility: **Private** (no public read access).
- Clients load images using short-lived (1 hour) signed URLs generated only for authenticated partner sessions.
- `storage.objects` policies for `select`, `insert`, `update`, and `delete` all require `bucket_id = 'timeline' and public.is_partner()` (see `supabase/003_storage.sql`).
- Object keys follow `photos/<uuid>.jpg`.

## 5. Hard Delete Order
1. Remove the object from the private `timeline` bucket via `src/api/storage.ts` (`storage.from('timeline').remove([storage_path])`).
2. Delete the row from `public.photos` (`delete from public.photos where id = $1`), which cascades deletion to matching rows in `public.notes` without leaving orphaned files.
