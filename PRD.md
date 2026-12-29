# Product Requirements Document (PRD) — Valentine Photo Vault PWA

## 1. Overview
A private, desktop-first Progressive Web App (PWA) built for two partners to store, browse, and annotate shared photos along a chronological timeline. The app opens with an animated *"Happy Valentine’s Day — Will you be my Valentine?"* card that auto-plays once per browser session after authentication. Each partner runs the app locally inside a Docker container on their own laptop (`127.0.0.1:5173`), and both laptops connect to one shared Supabase backend. Phones are out of scope.

## 2. Goals & Non-Goals
### Goals
- Provide a private photo vault restricted strictly to two pre-provisioned accounts listed in the `partners` table.
- Automatically place uploaded photos on a timeline using EXIF `DateTimeOriginal` (plus `OffsetTimeOriginal` when present), with manual date override for screenshots or forwarded images.
- Support dual-perspective notes on each photo: both partners can add any number of notes, and either partner can edit any note (the last editor is recorded).
- Support **hard delete** (removing the private Storage object first, then the Postgres metadata row with cascading note cleanup). Either partner can hard-delete any photo.
- Auto-play the Valentine’s opener once per session (`sessionStorage`), with a manual replay button in the header.
- Gate the vault behind a shared secret phrase once per session, after login (UX only, not security).
- Support a toggleable dark/light theme and clean API routing via `src/api/`.
- Ship a loopback-bound Docker setup (`127.0.0.1:5173:80`) with `.env.local` created by `scripts/setup.sh` at setup time.

### Non-Goals
- Public user registration, social feeds, comments from third parties, or public sharing links.
- Phone access, iOS Safari Home Screen installs, native App Store / TestFlight distribution.
- Storing photos, notes, or secret keys inside the Git repository.
- Storing full-resolution originals; only the compressed 1600px JPEG is kept.
- Server-side transcoding pipelines beyond client-side conversion and compression.

## 3. Target Users & Workflows
- **Primary Users:** Two partners, each authenticated via Supabase Auth from their own laptop.
- **Core Workflows:**
  1. **Sign In & Opener:** Authenticate -> secret-phrase gate (once per session, UX only) -> auto-play Valentine’s opener if `sessionStorage.valentine_intro_seen` is unset -> land on timeline.
  2. **Upload Photos:** Pick one or more images -> extract EXIF capture time from the original -> convert HEIC to JPEG if needed -> review list (date required only where EXIF is missing; optional location per photo) -> compress client-side -> upload each to the private `timeline` bucket -> insert `photos` row. Failed files show an error and a Retry action while the rest continue.
  3. **Browse:** Scroll the chronological timeline (newest first, loaded 30 at a time) grouped by Month/Year; open the photo detail modal to edit metadata and read/add/edit notes; replay the Valentine’s card.
  4. **Hard Delete:** Open delete confirmation modal -> remove Storage object -> delete `photos` row (cascading `notes`).

## 4. Functional Requirements
- **FR-1 (Auth):** Email/password login via Supabase Auth; public signups disabled; only users in `public.partners` can read or write anything.
- **FR-2 (EXIF & Override):** Client-side `exifr` extraction of `DateTimeOriginal` and `OffsetTimeOriginal`; editable date/time override before upload and afterwards from the photo detail modal, including rotation while editing date or location.
- **FR-3 (Conversion & Compression):** Convert HEIC with `heic2any` (loaded on demand); resize/compress client-side (max width `1600px`, JPEG ~0.8 quality), which strips all EXIF including GPS before upload.
- **FR-4 (Timeline & Notes):** Newest-first sort, Month/Year headers, optional location label, saved photo rotation for sideways images, and per-photo notes attributed to `author_id` with "edited by" attribution from `updated_by`.
- **FR-5 (Hard Delete):** Two-step confirmation; Storage removal before DB delete; user-visible error handling if either step fails.
- **FR-6 (Theme Toggle):** Dark/light toggle persisted in `localStorage` with `prefers-color-scheme` fallback and dynamic `<meta name="theme-color">`.
- **FR-7 (PWA):** `vite-plugin-pwa` manifest and an app-shell-only service worker so the vault installs as a desktop app from Chrome or Edge on `localhost`. Photos, `config.js`, and Supabase traffic are never cached.
- **FR-8 (Phrase Gate):** Once per browser session, after login, the partner enters the shared phrase; its normalized SHA-256 hash is compared against `VITE_VAULT_PHRASE_HASH`.

## 5. Release Plan
- **Valentine’s Day 2027 (core):** FR-1 through FR-8, location labels, metadata editing after upload, sign out, Docker.
- **Later:** "On This Day" filter and milestone badge UI (the `is_milestone` column already exists).

## 6. Success Metrics & Release Criteria
- Zero unauthenticated or non-partner access to `photos`, `notes`, `partners`, or `timeline` bucket objects.
- 100% of uploads from desktop browsers (including HEIC files) render via signed URLs.
- `.env.local` excluded by `.gitignore`; zero secrets or Supabase values in Docker image layers.
