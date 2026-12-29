# Code Style & Conventions

## 1. TypeScript & React
- Enable `strict: true` in `tsconfig.json`; avoid `any` in API contracts and EXIF/compression helpers.
- Keep React components focused on rendering and UI state; delegate Supabase queries, signed URLs, and hard deletes to `src/api/*`.
- Server state lives in TanStack Query, used only inside `src/hooks/*`; components consume hooks, never `src/api/*` query keys directly.
- Use explicit loading, empty, and error states for every async action (upload, note submit/edit, metadata edit, hard delete).
- Use the terms in `GLOSSARY.md` for names (e.g. `Note`, not `Caption`).

## 2. Styling & PWA
- Prefer Tailwind utility classes with `dark:` variants over ad-hoc inline stylesheets.
- Keep `manifest.json` / `vite-plugin-pwa` `start_url` and `scope` relative/configurable so subpath or root hosting both work.

## 3. Git & Hygiene
- Never commit `.env`, `.env.local`, screenshots, test photos, or SQL dumps containing real UUIDs/emails.
- Use small, descriptive commits separating API layer changes, UI/theme updates, and Docker/Nginx config.
