# Timeline Vault

A private photo timeline for two. Runs in Docker on each partner's laptop at `http://127.0.0.1:5173`, backed by one shared Supabase project. Specs live in `PRD.md`, `ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md`, `DESIGN_SYSTEM.md`, `TESTING.md`; vocabulary in `GLOSSARY.md`; decisions in `docs/adr/`.

## 1. Supabase (once, by one partner)
1. Create a Supabase project.
2. **Authentication → Sign In / Providers:** turn off "Allow new users to sign up".
3. **Authentication → Users → Add user** for both partners (check "Auto Confirm User").
4. **SQL Editor:** run `supabase/001_tables.sql`, then `002_policies.sql`, then `003_storage.sql`.
5. **SQL Editor:** paste `supabase/seed_partners.example.sql`, replace the placeholder emails and names, run it, and confirm it returns exactly 2 rows. Don't save real values in the repo.

## 2. Each laptop
1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and get a copy of this folder.
2. Run `./scripts/setup.sh`. It asks for the Project URL and the publishable/anon key (**Project Settings → API**; never the service_role/secret key) and the shared secret phrase, writes `.env.local`, and starts the container.
3. Open `http://127.0.0.1:5173`. In Chrome or Edge, use the install icon in the address bar to add it as an app.

Update later with `docker compose up -d --build`; stop with `docker compose down`.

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
