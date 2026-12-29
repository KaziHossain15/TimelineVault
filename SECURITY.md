# Security Specification

## 1. Threat Model & Trust Boundaries
- **Public Bundle Exposure:** Any Vite frontend exposes `VITE_SUPABASE_URL` and the publishable/anon key (here via `/config.js`). Security relies on Supabase Auth + RLS + Private Storage, not hidden frontend constants.
- **Two-Account Enforcement:**
  1. Disable public signups in Supabase Auth and provision only the two partner accounts.
  2. Insert exactly those two users into `public.partners` by hand in the dashboard; clients cannot write to that table.
  3. Enforce `public.is_partner()` in every Postgres and Storage RLS policy.
- **Secret Phrase Scope:** The shared secret phrase is **not** an identity boundary. It is a client-side UX lock *after* Supabase Auth, compared against a SHA-256 hash that is visible to anyone who can load `/config.js`. It never substitutes for per-user credentials or RLS.

## 2. Secrets & Local Machine Hygiene
- Never embed `service_role` keys in client code, `.env.local`, or Docker builds.
- Keep `.env.local` in `.gitignore`; create it with `scripts/setup.sh` on each laptop.
- Supabase values are injected into `/config.js` when the container starts, so the Docker image itself contains none.
- Bind Docker ports to loopback (`127.0.0.1:5173:80`) so the vault is not exposed on LAN interfaces.
- Committed SQL uses placeholders only; real UUIDs and emails are entered in the dashboard.

## 3. Media & Metadata Privacy
- Extract the capture time client-side, then re-encode through canvas compression, which strips GPS coordinates and all other EXIF tags.
- Load images via short-lived (1 hour) signed URLs generated only for authenticated partner sessions.
- The service worker caches the app shell only; it never caches photos, signed URLs, `config.js`, or Supabase responses.
- Provide an explicit **Sign Out** action that clears the Supabase session and the per-session phrase flag.
