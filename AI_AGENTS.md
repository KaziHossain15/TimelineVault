# AI_AGENTS.md

Operating instructions for AI coding agents working on this Valentine photo vault PWA.

## Source of Truth
Treat all of the following files as a single, unified specification (no contradictions):
- `PRD.md` — scope, workflows, functional requirements, release plan
- `DESIGN_SYSTEM.md` — theme tokens, typography, components, motion rules
- `ARCHITECTURE.md` — system topology, `src/` folder tree, `src/api/*` contracts, dataflow, Docker packaging
- `DATABASE.md` — Postgres tables, indexes, `is_partner()` RLS, private `timeline` bucket & hard-delete cascade
- `SECURITY.md` — trust boundaries, two-account enforcement, secret-phrase role, local/Docker hygiene
- `CODE_STYLE.md` — TypeScript strictness, component/API boundaries, Tailwind & Git conventions
- `TESTING.md` — automated checks plus security, EXIF/hard-delete, UX/session, and Docker verification gates
- `GLOSSARY.md` — domain language; use these terms in code and docs
- `docs/adr/` — recorded decisions; don’t reverse one without discussing it first

## Non-Negotiable Rules
1. **API Boundary:** UI components under `src/components/` and `src/hooks/` must never call `supabase.from()` or `supabase.storage` directly; route all persistence, signed URLs, and deletes through `src/api/*`.
2. **Hard Delete Order:** In `src/api/photos.ts` (`hardDeletePhoto`), remove the object from the private `timeline` bucket via `src/api/storage.ts` first, then delete the `public.photos` row so `public.notes` (`ON DELETE CASCADE`) cleans up without orphans.
3. **Auth & Privacy:** Keep public signups disabled in Supabase Auth, enforce `public.is_partner()` in every Postgres and Storage RLS policy, and treat the shared secret phrase strictly as a post-auth UX lock—never as Auth or RLS.
4. **Secrets & Repo Hygiene:** Never commit `.env`, `.env.local`, `service_role` keys, real UUIDs/emails, photos, or notes. Never bake Supabase values into the Docker image; they go into `/config.js` at container start. Bind `docker-compose.yml` to `127.0.0.1:5173:80`.
5. **EXIF & Media Pipeline:** Convert HEIC on demand, extract `DateTimeOriginal` (+ `OffsetTimeOriginal`) client-side with a manual date fallback, compress client-side (max width `1600px`, JPEG ~0.8, which strips GPS/EXIF), and render via short-lived signed URLs.
6. **Opener, Phrase & Theme:** Ask the phrase once per session (`sessionStorage.vault_phrase_ok`), then auto-play the Valentine’s opener once per session (`sessionStorage.valentine_intro_seen`) with a header replay button; persist dark/light mode in `localStorage` (`dark:` Tailwind class) and update `<meta name="theme-color">`.

## Agent Workflow
- Plan file edits before writing code; keep diffs scoped to the task.
- Preserve `src/api/*` signatures unless updating callers and tests together.
- Run `npx tsc --noEmit`, `npm test`, and `npm run build`, and explicitly report any unverified RLS, storage-policy, or Docker checks.
