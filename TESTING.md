# Testing Plan

## 1. Automated
- **Unit tests (`npm test`, Vitest):** `src/lib/*` — capture-time resolution and offsets, Month/Year grouping, date input round-trips, phrase normalization/hashing, compression options, photo rotation wrapping.
- **Access-policy script (`npm run check:rls`):** `scripts/check-rls.mjs` signs in with a third test account that is **not** in `public.partners` and also runs anonymously; it must see zero rows in `photos`, `notes`, and `partners`, and be denied on inserts and `timeline` uploads.
- **Type check & build:** `npx tsc --noEmit` and `npm run build`.

## 2. Security & Access Control (Must Pass Before Handoff)
- **Unauthenticated Read/Write:** Verify `anon` requests to `photos`, `notes`, `partners`, and `timeline` storage objects return empty/denied.
- **Third-Account Isolation:** Covered by `npm run check:rls`.
- **Bundle Audit:** Confirm `dist/` and Docker image layers contain zero `service_role` keys, Supabase values, or real photo assets: grep for your project ref and the first characters of your anon key (`grep -r "<project-ref>" dist/` returns nothing; a generic `*.supabase.co` string is supabase-js library code), and confirm the image has no `/usr/share/nginx/html/config.js` until the container starts.

## 3. Upload, EXIF & Hard Delete (Manual)
- **EXIF Present:** Upload a camera photo with `DateTimeOriginal`; verify timeline placement and that the stored JPEG has no GPS data.
- **EXIF Missing:** Upload a screenshot/forwarded image; verify the review list requires a date and that it sets `captured_at`.
- **HEIC:** Upload an iPhone HEIC file in Chrome; verify conversion, capture time, and display.
- **Batch Failure:** Go offline mid-batch; verify failed files show Retry and succeed after reconnecting.
- **Hard Delete:** Delete a photo with attached notes; confirm Storage object is removed, `photos` row is deleted, and `notes` cascade-delete with no orphaned files.
- **Note Editing:** Partner B edits Partner A’s note; verify "edited by" shows Partner B.
- **Rotation:** Rotate a sideways photo in Upload Review and again in the photo detail modal; reload and confirm both partners still see the saved orientation.

## 4. UX, Session & Docker Verification (Manual)
- **Phrase Gate:** Asked once per session after login; wrong phrase rejected; case and spacing ignored.
- **Valentine’s Opener:** Confirm auto-play on fresh session, suppressed on reload within same `sessionStorage`, and replayable via header button.
- **Dark Mode:** Toggle theme, reload, confirm `localStorage` persistence and `<meta name="theme-color">` update.
- **Docker Smoke Test:** Run `docker compose up -d --build`, confirm `127.0.0.1:5173` only (not `0.0.0.0`), verify `/config.js` contains values, SPA refresh routing on `/`, and "Install app" from Chrome or Edge.
