# ARCHITECTURE.md

## 1. System Topology
```text
[Partner laptop browser -> Docker on 127.0.0.1:5173]   (one per partner)
  ├── nginx serving the static build + /config.js written at container start
  ├── React + Vite + TypeScript + Tailwind (dark: class)
  ├── vite-plugin-pwa (manifest + app-shell-only service worker)
  ├── Client Pipeline: exifr -> heic2any (on demand) -> browser-image-compression
  ├── TanStack Query (inside src/hooks only)
  ├── API Routing Layer (src/api/*)
  └── sessionStorage (vault_phrase_ok, valentine_intro_seen) + localStorage (theme)
        │
        ▼ HTTPS (JWT Session)
[Supabase Cloud]   (shared by both laptops)
  ├── Auth (2 accounts, signups disabled)
  ├── Postgres (partners, photos, notes + RLS via is_partner())
  └── Storage (private `timeline` bucket + signed URLs)
```

## 2. Folder Structure
```text
src/
  api/
    client.ts          # Supabase client from runtime config & auth session helpers
    config.ts          # Reads window.__VAULT_CONFIG__ with import.meta.env fallback
    photos.ts          # Paged timeline query, insert, metadata update, hard delete
    notes.ts           # Dual-perspective notes list/add/update
    partners.ts        # Partner display names
    storage.ts         # Private bucket upload, signed URL batching, remove
  components/
    LoginScreen.tsx
    PhraseGate.tsx
    ValentineOpener.tsx
    Header.tsx
    TimelineFeed.tsx
    PhotoCard.tsx
    OrientedPhoto.tsx
    PhotoModal.tsx
    UploadModal.tsx
    DeleteConfirmModal.tsx
    ThemeToggle.tsx
  hooks/
    useTheme.ts
    useAuth.ts
    useTimeline.ts
    useNotes.ts
    usePartners.ts
  lib/
    exif.ts            # DateTimeOriginal + OffsetTimeOriginal extraction
    heic.ts            # On-demand HEIC -> JPEG conversion
    compress.ts        # Client-side resize/JPEG compression (strips EXIF/GPS)
    dates.ts           # Month/Year grouping, capture-time resolution, date input helpers
    rotation.ts        # Quarter-turn photo orientation
    phrase.ts          # Phrase normalization + SHA-256 comparison
  App.tsx
  main.tsx
supabase/              # Numbered SQL files pasted into the dashboard SQL editor
docker/                # nginx config + entrypoint script that writes config.js
scripts/               # setup.sh (writes .env.local), check-rls.mjs
```

There is no client-side router: the app moves between login, phrase gate, opener, and timeline based on state. nginx still keeps SPA fallback routing.

## 3. API Routing and Dataflow
UI components never call `supabase.from()` or `supabase.storage` directly; all backend traffic routes through `src/api/*`, and hooks wrap those calls with TanStack Query:

- **`src/api/config.ts` / `client.ts`:** Read `window.__VAULT_CONFIG__` (from `/config.js`, written by the container at startup) and fall back to `import.meta.env` during `npm run dev`. Only `VITE_SUPABASE_URL`, the publishable/anon key, and the phrase hash are used—never `service_role`.
- **`src/api/storage.ts`:** Handles private `timeline` bucket uploads (`uploadTimelinePhoto(file, path)`), batch signed URL generation (`getSignedUrls(paths, ttlSeconds)`), and object removal (`removeStorageObjects(paths)`).
- **`src/api/photos.ts`:** Implements `listPhotos({ cursor, limit })` (keyset pagination on `captured_at DESC, id DESC`), `createPhoto()` (removes the uploaded object if the row insert fails), `updatePhotoMeta()` (including `rotation`), and `hardDeletePhoto(id, storagePath)`—removing the Storage object via `storage.ts` first, then deleting the `public.photos` row so `public.notes` (`ON DELETE CASCADE`) cleans up without orphaned files.
- **`src/api/notes.ts`:** Implements `listNotesByPhoto(photoId)`, `addNote(photoId, content)`, and `updateNote(noteId, content)`.
- **`src/api/partners.ts`:** Implements `listPartners()` for display names.

Upload and read flows:
1. **Upload:** `<input type="file" multiple>` -> `lib/exif.ts` on the original file (capture time; review list asks for a date if absent) -> `lib/heic.ts` (HEIC only; conversion drops metadata, so EXIF is read first) -> `lib/compress.ts` (max width `1600px`, JPEG ~0.8, metadata stripped) -> `api/storage.ts` upload -> `api/photos.ts` metadata insert. Each file uploads independently with its own status and Retry.
2. **Read:** `hooks/useTimeline.ts` (infinite query, 30 per page) -> `api/photos.ts` query ordered by `captured_at DESC, id DESC` -> `api/storage.ts` signed URLs (1 hour TTL, refetched before expiry) -> `lib/dates.ts` Month/Year section headers in the viewer’s local time zone.

## 4. Docker Packaging
- **Multi-stage `Dockerfile`:** Builds the Vite + TypeScript bundle with `node:22-alpine` (`npm ci && npm run build`), then serves `/usr/share/nginx/html` from `nginx:1.27-alpine` with SPA fallback routing (`try_files $uri $uri/ /index.html;`).
- **Runtime config:** `docker/40-write-config.sh` runs from `/docker-entrypoint.d/` at container start and writes `/usr/share/nginx/html/config.js` from the container environment. nginx serves `config.js`, `sw.js`, and `index.html` with `Cache-Control: no-cache`.
- **Loopback Compose (`docker-compose.yml`):** Binds `127.0.0.1:5173:80` so the container is not exposed on LAN or public interfaces, and loads `.env.local` via `env_file` (gitignored, created by `scripts/setup.sh`).
- **No Baked Values:** The image contains no Supabase URL, keys, or phrase hash; `service_role` keys, photos, and notes stay out of the image and repository.
