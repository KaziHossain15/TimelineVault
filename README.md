# Timeline Vault

A private photo timeline for two. Runs in Docker on each partner's laptop at `http://127.0.0.1:5173`, backed by one shared Supabase project. Specs live in `PRD.md`, `ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md`, `DESIGN_SYSTEM.md`, `TESTING.md`; vocabulary in `GLOSSARY.md`; decisions in `docs/adr/`.

## Setup

Follow **[SETUP.md](SETUP.md)** for the full walkthrough: create the Supabase project, add the two partners, run `./scripts/setup.sh` on each laptop, and open the vault.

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
