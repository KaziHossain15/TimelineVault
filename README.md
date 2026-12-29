# Timeline Vault

A private photo timeline for two. Runs in Docker on each partner's laptop at `http://127.0.0.1:5173`, backed by one shared Supabase project. Specs live in `PRD.md`, `ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md`, `DESIGN_SYSTEM.md`, `TESTING.md`; vocabulary in `GLOSSARY.md`; decisions in `docs/adr/`.

## Setup

Follow **[SETUP.md](SETUP.md)** for the full walkthrough: create the Supabase project, add the two partners, run `./scripts/setup.sh` on each laptop, and open the vault.

## Tech stack

- **App:** React 19, TypeScript, Vite, Tailwind CSS
- **Data fetching:** TanStack Query
- **Backend:** Supabase Auth, Postgres, and private Storage
- **Media:** `exifr`, `heic2any`, `browser-image-compression`
- **PWA:** `vite-plugin-pwa` (app shell only)
- **Hosting:** Docker, Node 22 Alpine build, nginx 1.27 Alpine, loopback `127.0.0.1:5173`
- **Tests:** Vitest, plus `scripts/check-rls.mjs` for access-policy checks

## Future considerations

### Photo caching

Photos are private. They load through 1-hour signed links, and the service worker caches only the app shell. Do not cache photos, signed URLs, or Supabase responses in the service worker.

If the timeline later feels slow, or free-tier bandwidth becomes a concern, a client cache can help. Signed links change when they refresh, so the browser may download the same JPEG again even though the file did not change.

If you add a cache later:

- Keep it in memory, not in Cache Storage or IndexedDB, unless you also have a clear private-data policy.
- Key it by `storage_path`, not by the signed URL.
- Reuse the downloaded blob when a signed link is refreshed.
- Clear cached photos on sign-out and hard delete.
- Leave the service worker as app-shell only.

For two people on laptops, with 30 photos loaded at a time, the current setup is enough until scrolling or reloads feel wasteful.

## Development
```sh
npm install
npm run dev          # reads .env.local
npm test             # unit tests for src/lib
npm run build        # type check + production build
RLS_TEST_EMAIL=... RLS_TEST_PASSWORD=... npm run check:rls   # third, non-partner account
```

## License
Copyright 2026 Kazi Hossain. Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE).
