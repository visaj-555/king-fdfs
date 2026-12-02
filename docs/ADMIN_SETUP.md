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

## Extra migration (global screen + show time)

After `001`, also run:

`supabase/migrations/002_global_show_details.sql`

This stores one shared screen number / show time for every ticket.

## Database

**Pick one path only (do not do both blindly):**

### A) Manual SQL Editor (already done)
If you already ran `001_king_fdfs_setup.sql` in the SQL Editor, mark it applied so `db push` won’t recreate tables:

```bash
supabase migration repair --status applied 001
```

Or in SQL Editor:

```sql
INSERT INTO supabase_migrations.schema_migrations (version)
VALUES ('001')
ON CONFLICT DO NOTHING;
```

### B) Fresh project via CLI
Run `supabase db push` once. The migration is idempotent (`IF NOT EXISTS` / `ON CONFLICT`).

Do **not** use the service-role key in the frontend.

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

Migration adds `seats` and `bookings` to `supabase_realtime`. Confirm under Database → Replication if needed.

## Local verify

```bash
npm run dev
```

- Visit `/login`, sign in as an allowlisted admin.
- Allocate a seat, confirm it appears for the other admin after refresh/realtime.
- Cancel/release and confirm seat returns to available.
- Non-allowlisted login should fail with “Not an authorized admin”.

## Deploy (Vercel)

1. Connect repo, set env vars.
2. Build command: `npm run build`
3. Output: `dist`
4. Run SQL migration on the linked Supabase project before first production login.

## Notes

- Seat layout matches app config: **266 seats**, INOX Himalaya Mall, show date **2026-12-24**.
- Checklist/notes remain localStorage-only.
- Booking mutations go through RPCs (`allocate_seats`, `update_booking`, `mark_booking_sold`, `cancel_booking`) with row locks to prevent double-booking.
- This checklist was not executed against your live Supabase project in this session.
