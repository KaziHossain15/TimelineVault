-- 004: photo display rotation. Run after 001. Safe to re-run.
-- Needed on existing projects whose photos table was created before this column existed.

alter table public.photos
  add column if not exists rotation smallint not null default 0;

alter table public.photos
  drop constraint if exists photos_rotation_check;

alter table public.photos
  add constraint photos_rotation_check check (rotation in (0, 90, 180, 270));
