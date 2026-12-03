# Development roadmap

Work proceeds phase by phase; each phase ends with checks, doc updates, a report and approval before the next.

## Phase 1 — Foundation  ·  🟡 in progress

- [x] Repository + git init
- [x] Next.js 16 frontend (App Router, TS, SCSS Modules, React Query, Axios, RHF, Zod, date-fns, Supabase SSR)
- [x] Frontend structure: `features/`, `components/`, `lib/` (env, api client, supabase clients, query client), SCSS abstracts
- [x] Express 5 + TypeScript backend (ESM), layered folders
- [x] Prisma 7 + `@prisma/adapter-pg`, `prisma.config.ts`, generated client
- [x] Env validation (Zod), Pino logging, Helmet, CORS, rate limiting, error handling, `validate` + `authenticate` middlewares
- [x] Health endpoints `/api/v1/health`, `/api/v1/health/db`; foundation tests (Vitest + Supertest)
- [x] AGENTS.md, CLAUDE.md, docs skeleton
- [x] Supabase project `practice` (ref `fpikciapietayqpbgcug`) linked: `frontend/.env.local` filled, `backend/.env` has URL + publishable key
- [ ] `backend/.env`: insert DB password into `DATABASE_URL` / `DIRECT_URL`, add service role key, verify `/health/db`
- [ ] Clean leftover data in `practice` (table `public.tasks`, 2 auth users) — SQL was declined, needs user confirmation
- [ ] Docker setup for local development
- [x] Figma design tokens → `styles/abstracts/_variables.scss`, base UI components

## Frontend layout (UI only, mock data)  ·  ✅ done

- [x] Figma screens 1:1: Home, Search/directory, Booking & checkout, Business dashboard
- [x] Design system: tokens, Inter (latin+cyrillic), icon set generated from Figma SVGs (`components/ui/Icon`)
- [x] UI kit (`components/ui`): Button, Badge, Card, Field/Input/Select/Textarea/Checkbox/Switch, Avatar, Rating, Tabs, Table, Modal, EmptyState, PageHeader
- [x] Pages not in Figma, same visual system: auth (login, register, forgot/reset password, verify email), business & specialist profiles, for-business, help, terms, privacy, customer area (8 pages), owner area (13 pages), specialist area (9 pages)
- [x] Russian UI, RUB currency, 24h time (`lib/format.ts`)
- [x] Auth forms call Supabase Auth directly (sign up / in, reset password)
- [ ] Replace mocks (`features/*/mock.ts`) with React Query + API as backend phases land
- [ ] `proxy.ts` route protection + role-based redirects (Phase 2)

## Backend (Phases 2–7, server side)  ·  ✅ implemented, ⚠️ not yet run against the live DB

- [x] Full Prisma schema (23 tables) + init migration with exclusion constraint, CHECKs, partial unique indexes, RLS — applied to `practice`
- [x] Auth: Supabase JWT verification (`getClaims`), profile auto-creation, roles & business memberships from DB, `requireRole`, service-level ownership checks
- [x] Businesses, categories, branches, services, specialists, specialist-service assignments, weekly hours, schedule exceptions
- [x] Availability engine (timezone/DST-safe, breaks, days off, special hours, buffer, lead time, horizon) + booking with advisory lock + DB exclusion constraint
- [x] Appointment state machine, cancellation policy, reschedule with audit history
- [x] Payments removed from the product (2 Dec 2026): endpoints, tables, booking step and pages deleted — visits are paid at the studio ([PAYMENTS.md](PAYMENTS.md))
- [x] Owner adds a specialist by email without prior sign-up: account created via Supabase admin API with a one-time temporary password
- [x] Performance for the remote DB: persistent warmed pool, Prisma relationJoins, 15 s current-user cache, availability in 2 round trips (request after a pause 2 s → 0.4 s; availability 3 s → 0.8 s)
- [x] Verified reviews + rating cache, loyalty ledger (earn once per visit), favorites, waitlist with slot holds & offers, in-app notifications
- [x] Background jobs: reminders (24 h), waitlist offer expiry
- [x] Tests: 38 unit/HTTP tests (availability, state machines, loyalty, reviews, authZ, temporary passwords); real-DB concurrency test (`RUN_DB_TESTS=true`)
- [ ] Fill `DATABASE_URL`/`DIRECT_URL` password → `prisma migrate resolve --applied 20261202000000_init` → run `RUN_DB_TESTS=true npm test`
- [x] Frontend connected to the API: all mocks removed; React Query hooks per domain; `proxy.ts` session refresh + redirect of anonymous users; role-based landing (`/account`); owner onboarding (create business); live availability, booking, reschedule, cancel, reviews, waitlist, favorites, loyalty, notifications, schedule management
- [x] Live DB connected; init migration baselined (`prisma migrate resolve`); schema has no drift (except the unrelated legacy table `public.tasks`)
- [x] Real-DB tests (`RUN_DB_TESTS=true npm test`): 5 concurrent bookings of one slot → exactly 1 succeeds; full flow (owner → studio → service → specialist → hours → booking → reschedule → complete → loyalty → review → cancel; specialist without account → temporary password) — 12/12 pass, data and auth users cleaned up
- [x] Booking transaction split in two phases (context/schedule before the lock, busy intervals + writes under it); Prisma tx limits raised for the remote DB
- [ ] Browser E2E with real Supabase Auth accounts (needs a confirmed owner and customer account)
- [x] Image uploads to Supabase Storage: 4 buckets with size/MIME limits, `POST /uploads` (permissions, magic-byte check, unique names, old file cleanup); UI for studio cover/logo, service photo, specialist photo, avatar; verified against live Storage
- [ ] Email/push notification channels

## Phase 2 — Authentication & authorization  ·  ⏳ (frontend part)
Supabase sign up / in / out, email verification, password reset, `proxy.ts` session refresh, User sync, roles, protected routes, permission middleware.

## Phase 3 — Business management  ·  ⏳
Businesses, categories, branches, services, employees, specialist-service assignments, working hours.

## Phase 4 — Customer experience  ·  ⏳
Search, filters, business & specialist profiles, favorites.

## Phase 5 — Booking engine  ·  ⏳
Availability, calendar, time slots, booking creation, double-booking protection, cancellation, rescheduling.

## Phase 6 — Payments  ·  ✗ dropped
Slotly takes no payments — see [PAYMENTS.md](PAYMENTS.md).

## Phase 7 — Additional features  ·  ⏳
Verified reviews, loyalty, waitlist, notifications, background jobs, analytics.

## Phase 8 — Testing & deployment  ·  ⏳
Unit/integration/authorization/concurrency tests, production config, Vercel + Render/Railway, monitoring.

## Known issues

- `npm audit` (backend) reports a high-severity advisory in `effect`, a transitive dependency of the **Prisma CLI** (dev-only, not in the runtime bundle). The only "fix" downgrades to Prisma 6. Re-check on the next Prisma release.
- `npm view prisma` `latest` tag currently points to `8.0.0-rc` — Prisma is pinned to `7.10.1` (CLI, client and adapter must stay on the same version).

## Open questions

- Default timezone & currency per business?
- Cancellation policy rules (hours before start, fees)?
- Background job runner: in-process scheduler vs pg-boss?
