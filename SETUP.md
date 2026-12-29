# Setup

One partner does the Supabase steps once. Both partners then run the vault on their own laptops against that same project.

Do not commit `.env.local`, real emails, real user IDs, photos, or notes.

## 1. Create the Supabase project

1. Sign in at [https://supabase.com](https://supabase.com).
2. Click **New project**.
3. Choose a name, a database password, and a nearby region.
4. Wait until the project is ready.

## 2. Turn off public signups

1. Open **Authentication**.
2. Open **Sign In / Providers** (or **Settings**, depending on the dashboard).
3. Turn **Allow new users to sign up** off.
4. Leave **Email** enabled. The vault uses email and password.

## 3. Create the two partner accounts

Create the users **before** the seed SQL. The seed looks up accounts by email.

1. Open **Authentication → Users**.
2. Click **Add user → Create new user**.
3. Enter partner A's email and password.
4. Check **Auto Confirm User**.
5. Repeat for partner B.

Keep those two emails handy. Do not put them in the repo.

## 4. Run the SQL files in order

Open **SQL Editor**. For each file below, copy the whole file, paste it, and click **Run**. Wait for success before the next file.

| Order | File | What it does |
| --- | --- | --- |
| 1 | [`supabase/001_tables.sql`](supabase/001_tables.sql) | Creates tables, indexes, `is_partner()`, and edit triggers |
| 2 | [`supabase/002_policies.sql`](supabase/002_policies.sql) | Turns on row-level security so only partners can read or write |
| 3 | [`supabase/003_storage.sql`](supabase/003_storage.sql) | Creates the private `timeline` bucket and storage policies |
| 4 | [`supabase/004_rotation.sql`](supabase/004_rotation.sql) | Adds photo rotation. Required on projects created before this column existed |

These files are safe to re-run. If a run fails, fix that file and run it again. Do not skip ahead: `002` and `003` need `is_partner()` from `001`.

When step 3 finishes, open **Storage**. You should see a bucket named `timeline` that is not public.

## 5. Add the two partners

1. Copy [`supabase/seed_partners.example.sql`](supabase/seed_partners.example.sql) into the SQL Editor.
2. Replace the placeholders **in the editor only**:
   - `partner-a@example.com` → partner A's real email
   - `PARTNER_A_NAME` → the name that should appear on notes
   - `partner-b@example.com` → partner B's real email
   - `PARTNER_B_NAME` → partner B's display name
3. Click **Run**.
4. The last query must return **exactly 2 rows**.

If it returns 0 or 1 row, the emails do not match the Auth users. Fix the emails and run the seed again.

Do not save the filled-in SQL in the repo. `supabase/seed_partners.sql` is gitignored.

## 6. Copy the two values the app needs

1. Open **Project Settings → API** (newer dashboards may say **API Keys**).
2. Copy:
   - **Project URL**, like `https://abcdefgh.supabase.co`
   - The **anon** or **publishable** key

Use only the Project URL. Do not paste the REST URL that ends in `/rest/v1`. `scripts/setup.sh` will strip that extra path if you paste it by mistake, but the Project URL is the correct value.

Never use the **service_role** or **secret** key. The setup script refuses those keys.

## 7. Set up each laptop

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and start it.
2. Get a copy of this project.
3. From the project folder, run:

```sh
./scripts/setup.sh
```

The script asks for:

1. The Project URL
2. The anon / publishable key
3. The shared secret phrase, twice

Both laptops must use the **same** Project URL, the **same** key, and the **same** phrase. The script writes `.env.local` on that laptop only, then offers to build and start Docker.

If `.env.local` already exists, the script asks before overwriting it.

## 8. Open the vault

1. Go to [http://127.0.0.1:5173](http://127.0.0.1:5173).
2. Sign in with one of the two partner accounts.
3. Enter the shared secret phrase.
4. The Valentine opener should appear, then the timeline.

In Chrome or Edge, use the install icon in the address bar to add the vault as an app.

Useful commands:

```sh
docker compose up -d --build   # rebuild and start after code changes
docker compose down            # stop the vault
```

## Checklist

- Public signups are off
- Exactly two Auth users exist
- `public.partners` has exactly two rows
- Storage shows a private `timeline` bucket
- The app is using the anon / publishable key, not service_role
- Signing in as a partner works
- Any other account lands on "This vault is private"

## If something fails

- **"Vault isn't set up yet"**: `.env.local` is missing or incomplete. Run `./scripts/setup.sh` again.
- **"Sign in failed: Invalid path specified in request URL"**: the Project URL still includes `/rest/v1`. Re-run setup and paste `https://xxxx.supabase.co` only.
- **Sign-in works, then "This vault is private"**: that email is not in `public.partners`. Re-run the seed with the exact Auth emails.
- **Photos will not upload**: `003_storage.sql` did not finish, or the `timeline` bucket is missing.
- **SQL error on `002` or `003`**: run `001_tables.sql` first.
- **Docker cannot start**: open Docker Desktop, wait until it is running, then run `docker compose up -d --build`.
