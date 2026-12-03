# Database

Source of truth: `backend/prisma/schema.prisma` + `backend/prisma/migrations/`.
Applied to Supabase project **practice** as migration `20261202000000_init` (via Supabase MCP — see *Migrations* below).

## Conventions

- PostgreSQL (Supabase), Prisma 7 with `@prisma/adapter-pg`.
- UUID primary keys; `created_at` / `updated_at` (`timestamptz(3)`, UTC).
- snake_case tables/columns via `@@map` / `@map`.
- Money: `DECIMAL(10,2)` + `currency CHAR(3)`.
- Local times of day: **minutes since midnight** (`SMALLINT`), local dates: `DATE`, both in the branch timezone.
- Business data is soft-deleted (status flags); history tables use `ON DELETE RESTRICT`.

## Entities

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `users` | App profile linked to Supabase Auth | `supabase_user_id` UNIQUE, `email` UNIQUE |
| `user_roles` | CUSTOMER / BUSINESS_OWNER / SPECIALIST | UNIQUE (user_id, role) |
| `business_memberships` | OWNER / MANAGER / SPECIALIST per business — **authorization source** | UNIQUE (user_id, business_id) |
| `business_categories` | Catalog categories | `slug` UNIQUE |
| `businesses` | Profile, rating cache, currency, **booking rules** (cancellation window, buffer, lead time, horizon, slot step, auto-confirm) | `slug` UNIQUE, CHECK on rules |
| `branches` | Address, geo, **IANA timezone**, status | |
| `employees` | Specialist at a branch | UNIQUE (user_id, branch_id) |
| `services` | Duration, price, active flag | CHECK duration > 0, price ≥ 0 |
| `specialist_services` | Who provides what | UNIQUE (specialist_id, service_id) |
| `working_hours` | Weekly hours; `specialist_id NULL` = branch hours | CHECK 1–7 / 0–1440; partial UNIQUE per (specialist, day) and (branch, day) |
| `schedule_exceptions` | DAY_OFF / BREAK / HOLIDAY / SPECIAL_HOURS for branch or specialist | CHECK owner present, valid range |
| `appointments` | Booking (UTC `start_at`/`end_at`), status, `price_at_booking` | **EXCLUDE no overlap**, CHECK end > start |
| `appointment_events` | Audit: created / status change / reschedule / cancel | |
| `slot_holds` | Temporary reservation for waitlist offers | CHECK end > start |
| `favorites` | | UNIQUE (customer_id, business_id) |
| `reviews` | Verified review | `appointment_id` UNIQUE, CHECK rating 1–5 |
| `waitlist` | Desired day + time range, offer state | CHECK end > start |
| `loyalty_programs` | One per business | `business_id` UNIQUE |
| `loyalty_transactions` | Append-only ledger | UNIQUE (appointment_id, type) → no double rewards |
| `notifications` | In-app notifications | index (user_id, is_read, created_at) |

## Double-booking protection

```sql
ALTER TABLE appointments ADD CONSTRAINT appointments_no_overlap
  EXCLUDE USING gist (specialist_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&)
  WHERE (status IN ('PENDING','CONFIRMED'));
```

Requires `btree_gist` (installed in schema `extensions`). Verified on the live DB: overlapping insert → rejected, back-to-back → accepted.

## Row Level Security

RLS is **enabled on every table with no policies**: the public anon/publishable key cannot read or write app data. The backend connects as the table owner through Prisma and enforces authorization in services.

## Transactions

Booking, reschedule, cancel, status change (+loyalty), review (+rating cache), waitlist offer/accept, adding a specialist (profile + employment + membership + role) — each runs in `prisma.$transaction`. Booking/rescheduling also take `pg_advisory_xact_lock(specialist)`.

Migration `20261202120000_remove_payments` dropped `payments`, `refunds`, `payment_webhook_events`, the payment enums, the payment notification types and `businesses.deposit_percent` (see [PAYMENTS.md](PAYMENTS.md)).

## Performance (remote database)

The database is in a far region (~0.3 s per round trip, ~2 s to open a connection), so round trips dominate response time:

- **Pool** (`config/prisma.ts`): 10 connections, idle timeout 10 min, TCP keep-alive; `server.ts` opens all 10 at startup (`warmUpPool`). pg's default 10 s idle timeout used to cost ~2 s after every short pause.
- **`relationJoins`** (Prisma preview feature in `schema.prisma`): an `include` is one SQL query with joins instead of one query per relation (e.g. user + roles + memberships: 3 queries → 1).
- **Current user cache** (`services/current-user-cache.ts`): 15 s in-process cache of user + roles + memberships per Supabase user; invalidated when a studio is created, a specialist is added or the profile changes. Any future code that removes roles/memberships must invalidate it too.
- **Availability**: branch + business, service and specialists load in one parallel round, then schedule + busy intervals in a second one.

The real fix is running the backend in the same region as the database (production: deploy Render/Railway in the Supabase region).

## Migrations

- Dev: `npm run prisma:migrate -- --name <change>` (uses `DIRECT_URL`).
- Prod: `npm run prisma:deploy`.
- The init migration was applied through the Supabase MCP and then baselined with `npx prisma migrate resolve --applied 20261202000000_init` (done on `practice`). `prisma migrate status` → up to date.
- Integration tests against a real DB: `RUN_DB_TESTS=true npm test` (creates and removes its own fixtures).
- Seed reference data: `npm run db:seed` (categories; already inserted on `practice`).
- Never edit applied migrations or change tables in the dashboard.
