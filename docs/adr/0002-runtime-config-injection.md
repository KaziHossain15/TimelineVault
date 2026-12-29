# Supabase settings injected into /config.js at container start

Vite normally bakes `VITE_*` variables into the bundle at build time, so loading `.env.local` into the running container (as originally specified) would have no effect. Instead of passing them as Docker build arguments, a script in nginx's `/docker-entrypoint.d/` writes `/config.js` (`window.__VAULT_CONFIG__ = {...}`) from the container environment on every start, and `src/api/config.ts` reads it, falling back to `import.meta.env` for `npm run dev`. This keeps the image free of any Supabase URL, key, or phrase hash, and lets each Partner's laptop use the same image with its own `.env.local`.

## Consequences
- `config.js` must be served with `Cache-Control: no-cache` and excluded from the service worker precache, or a stale config could survive a settings change.
