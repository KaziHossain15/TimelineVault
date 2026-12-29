-- 001: tables, indexes, partner check, triggers.
-- Paste into the Supabase dashboard SQL editor and run. Safe to re-run.

create table if not exists public.partners (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) > 0)
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  captured_at timestamptz not null,
  location_label text,
  uploaded_by uuid not null references auth.users (id),
  is_milestone boolean not null default false,
  rotation smallint not null default 0 check (rotation in (0, 90, 180, 270)),
  created_at timestamptz not null default now()
);

-- Existing projects created before rotation existed: add the column if missing.
alter table public.photos
  add column if not exists rotation smallint not null default 0;

alter table public.photos
  drop constraint if exists photos_rotation_check;

alter table public.photos
  add constraint photos_rotation_check check (rotation in (0, 90, 180, 270));

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos (id) on delete cascade,
  author_id uuid not null references auth.users (id),
  content text not null check (length(trim(content)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  updated_by uuid references auth.users (id)
);

create index if not exists photos_captured_at_idx
  on public.photos (captured_at desc, id desc);

create index if not exists notes_photo_id_created_at_idx
  on public.notes (photo_id, created_at asc);

-- Partner check used by every RLS policy (tables and storage).
create or replace function public.is_partner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.partners where user_id = auth.uid());
$$;

revoke all on function public.is_partner() from public, anon;
grant execute on function public.is_partner() to authenticated;

-- Photos: identity columns never change after insert.
create or replace function public.photos_keep_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id := old.id;
  new.storage_path := old.storage_path;
  new.uploaded_by := old.uploaded_by;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists photos_keep_identity on public.photos;
create trigger photos_keep_identity
  before update on public.photos
  for each row execute function public.photos_keep_identity();

-- Notes: either partner may edit any note; record who edited it last.
create or replace function public.notes_track_edit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id := old.id;
  new.photo_id := old.photo_id;
  new.author_id := old.author_id;
  new.created_at := old.created_at;
  if new.content is distinct from old.content then
    new.updated_at := now();
    new.updated_by := auth.uid();
  else
    new.updated_at := old.updated_at;
    new.updated_by := old.updated_by;
  end if;
  return new;
end;
$$;

drop trigger if exists notes_track_edit on public.notes;
create trigger notes_track_edit
  before update on public.notes
  for each row execute function public.notes_track_edit();
