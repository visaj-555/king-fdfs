# KING FDFS — Admin / Supabase setup

Client: `src/lib/supabase.ts` (publishable key only).

## Environment

`.env.local` (gitignored via `*.local`):

```
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

Vercel: add the same two variables in Project Settings → Environment Variables
(Production + Preview), then **Redeploy**. Vite embeds `VITE_*` at build time — adding
vars without redeploying leaves a blank site.

## Migrations on git push (recommended)

Pushing migration files to `main` / `master` runs
`.github/workflows/supabase-migrations.yml`, which executes `supabase db push`.

Add these **GitHub repo secrets** (Settings → Secrets and variables → Actions):

| Secret | Where to get it |
| --- | --- |
| `SUPABASE_ACCESS_TOKEN` | [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens) |
| `SUPABASE_PROJECT_ID` | Project Settings → General → Reference ID |
| `SUPABASE_DB_PASSWORD` | Project Settings → Database → Database password |

You can also run the workflow manually via Actions → **Supabase Migrations** → Run workflow.

Do **not** paste migrations into the Supabase SQL Editor for ongoing changes.

### First-time / already applied SQL

If `001` / `002` were already applied manually in the SQL Editor, mark them so CI does not fight history:

```bash
supabase link --project-ref YOUR_PROJECT_ID
supabase migration repair --status applied 001
supabase migration repair --status applied 002
```

Then push; CI will apply `003_checklist_notes_sync.sql` and later migrations.

## What syncs

| Data | Storage |
| --- | --- |
| Seats / bookings / show details | Supabase (realtime) |
| Event checklist tasks | Supabase `event_tasks` (realtime) |
| Notes | Supabase `event_notes` (realtime) |
| Task category dropdown prefs | localStorage only |

## Auth (exactly two admins)

1. Authentication → Providers → Email enabled.
2. Disable public sign-ups (invite/create users only).
3. Create two users (you + Mizan).
4. Allowlist their emails (lowercase):

```sql
INSERT INTO public.admin_allowlist (email) VALUES ('you@example.com');
INSERT INTO public.admin_allowlist (email) VALUES ('mizan@example.com');
```

Max two rows (enforced by trigger). Both admins have identical access.

## Realtime

Migrations add `seats`, `bookings`, `show`, `event_tasks`, and `event_notes` to
`supabase_realtime`. Confirm under Database → Replication if needed.

## Local verify

```bash
npm run dev
```

- Visit `/login`, sign in as an allowlisted admin.
- Allocate a seat, confirm it appears for the other admin after refresh/realtime.
- Add a checklist task / note; confirm the other admin sees it.
- Cancel/release and confirm seat returns to available.
- Non-allowlisted login should fail with “Not an authorized admin”.

## Deploy (Vercel)

1. Connect repo, set env vars.
2. Build command: `npm run build`
3. Output: `dist`
4. Migrations apply via GitHub Action on push (see above) — not from Vercel.

## Notes

- Seat layout matches app config: **266 seats**, INOX Himalaya Mall, show date **2026-12-24**.
- Booking mutations go through RPCs (`allocate_seats`, `update_booking`, `mark_booking_sold`, `cancel_booking`) with row locks to prevent double-booking.
- Checklist/notes use RLS admin policies on `event_tasks` / `event_notes`.
