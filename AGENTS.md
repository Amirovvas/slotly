# AGENTS.md — Slotly

Project-wide instructions for AI coding agents (and humans). Read this before changing anything.

## 1. Project overview

Slotly is an appointment booking and business management platform with three roles:

- **CUSTOMER** — discovers businesses, books/cancels/reschedules appointments, favorites, waitlist, reviews, loyalty.
- **BUSINESS_OWNER** — manages businesses, branches, services, employees, schedules, appointments, customers, reviews, loyalty, waitlist, analytics.
- **SPECIALIST** — manages own schedule (working hours, breaks, days off) and assigned appointments.

Multi-business, multi-branch, multi-employee. Backend is the single source of truth for permissions, availability and prices. There are **no payments in the app** — visits are paid at the studio (see `docs/PAYMENTS.md`).

## 2. Technology stack

| Layer | Tech |
| --- | --- |
| Frontend | Next.js 16 App Router, React 19, TypeScript, **SCSS Modules** (no Tailwind, no shadcn/ui), TanStack Query, Axios, React Hook Form, Zod 4, date-fns, `@supabase/ssr` |
| Backend | Node.js, Express 5, TypeScript (ESM, NodeNext), Prisma 7 with `@prisma/adapter-pg`, Zod 4, Helmet, CORS, express-rate-limit, Pino |
| Data / Auth / Files | Supabase PostgreSQL, Supabase Auth, Supabase Storage |
| Tests | Vitest + Supertest (backend) |
| Deploy | Vercel (frontend), Render or Railway (backend) |

> **Next.js 16 differs from older versions.** Before writing frontend code, read the relevant guide in `frontend/node_modules/next/dist/docs/` (see `frontend/AGENTS.md`). Notable: `cacheComponents` is enabled, `middleware.ts` is now `proxy.ts`, request APIs (`cookies()`, `headers()`, `params`) are async.
>
> **Prisma 7 differs from Prisma ≤ 6.** Config lives in `backend/prisma.config.ts`, the client is generated into `backend/src/generated/prisma` and imported from `../generated/prisma/client.js`, and a driver adapter (`PrismaPg`) is required.

## 3. Folder structure

```
slotly/
├── frontend/                # Next.js app (independent npm project)
│   └── src/
│       ├── app/             # routes only: (public) (auth) customer/ owner/ specialist/
│       ├── features/<domain>/   # domain UI, hooks, api calls (auth, businesses, appointments, ...)
│       ├── components/ui/   # reusable presentational components (Button, Input, Modal...)
│       ├── components/layout/
│       ├── hooks/           # cross-feature hooks
│       ├── lib/             # env, api client (axios), supabase clients, query client
│       ├── services/        # cross-feature API services
│       ├── schemas/         # shared Zod schemas
│       ├── types/           # shared TS types (api.ts mirrors backend response contract)
│       └── styles/          # globals.scss + abstracts/ (variables, mixins)
├── backend/                 # Express API (independent npm project)
│   ├── prisma/              # schema.prisma, migrations/
│   ├── prisma.config.ts
│   ├── src/
│   │   ├── config/          # env, logger, prisma, supabase
│   │   ├── middlewares/     # authenticate, validate, rate-limit, error-handler
│   │   ├── routes/          # one router per domain, mounted in routes/index.ts at /api/v1
│   │   ├── controllers/     # thin: parse validated input → call service → send response
│   │   ├── services/        # business logic, authorization, transactions
│   │   ├── repositories/    # Prisma queries only
│   │   ├── validators/      # Zod request schemas per domain
│   │   ├── jobs/            # background jobs (reminders, waitlist, expirations)
│   │   ├── types/
│   │   ├── utils/           # AppError, response helpers
│   │   ├── generated/       # Prisma client (generated, git-ignored)
│   │   ├── app.ts           # createApp() — no listen(), used by tests
│   │   └── server.ts        # listen + graceful shutdown
│   └── tests/
├── docs/                    # architecture & domain documentation
├── AGENTS.md / CLAUDE.md / README.md
```

## 4. Architecture rules

- Frontend and backend are **separate applications**; they communicate only via REST `/api/v1`.
- Request flow in backend: `route → middlewares (authenticate, validate) → controller → service → repository → Prisma`.
- **Controllers are thin.** No business logic, no Prisma calls.
- **Business logic lives in services.** Authorization (ownership / membership checks) happens in services, not only in middleware.
- **Database access only in repositories.** Services get a transaction client passed in when a transaction is needed.
- Multi-record changes use `prisma.$transaction`.
- React components contain no business rules. Data fetching goes through `features/<domain>/api` + React Query hooks.
- Frontend never computes availability, prices or permissions authoritatively — it only displays what the API returns.

## 5. Coding conventions

- TypeScript `strict` everywhere. No `any` without a comment explaining why.
- Backend is ESM: relative imports end with `.js` (`import { x } from "./foo.js"`).
- Throw `AppError` (`backend/src/utils/app-error.ts`) for expected errors; never send error responses manually from controllers.
- Express 5 forwards async errors automatically — do not wrap handlers in try/catch just to call `next(err)`.
- Controllers parse input with the Zod schemas in `validators/` (`schema.parse(req.body)`); never pass raw `req.body` / `req.query` to services.
- Get the caller with `currentUser(req)` (after `requireAuth`). Resource permissions: `accessService.assertBusinessRole(...)` in services.
- Repositories take an optional `db: Db` (root client or transaction client) — pass `tx` inside `prisma.$transaction`. Services never call `prisma.<model>` directly.
- Inside a transaction never let a unique violation throw (it aborts the tx): use `createMany({ skipDuplicates: true })` for idempotent inserts.
- Pure business rules live in `services/**/rules.ts` and `services/availability/engine.ts` — keep them I/O-free and unit-tested.
- Dates: store UTC in DB, convert to branch timezone for display. Use `date-fns` on frontend.
- Styling: one `Component.module.scss` per component, start with `@use "abstracts" as *;`, use tokens from `styles/abstracts/_variables.scss` — no hard-coded colors/spacing once Figma tokens are in. Mobile-first via `@include media-up("md")`.
- Keep components small; prefer Server Components, add `"use client"` only where interactivity/hooks are needed.
- UI language is **Russian**. Money/dates/plurals go through `frontend/src/lib/format.ts` (ru-RU, RUB, 24h) — never format inline.
- Reuse the UI kit from `@/components/ui` (Button, Field/Input, Card, Badge, Table, Modal, Tabs, …) before writing new markup.
- Icons: `<Icon name="…" />`. Figma icons are generated into `components/ui/Icon/icon-data.ts` (don't edit); new icons go to `extra-icons.ts` in the same style (20×20, stroke 1.7, round caps, `currentColor`).
- All data comes from the API via React Query hooks in `features/*/api.ts` (`http` helper in `lib/api/request.ts`, keys in `lib/query-keys.ts`). Response types: `types/api-models.ts` (Decimals are strings → `Number()`). No mock data.
- Every data view handles loading (`LoadingRows`/`Skeleton`), error (`ErrorState`, Russian text via `errorMessage()`), and empty (`EmptyState`) states. Mutation errors → `InlineError`.
- Personal, time-dependent views (dashboards, customer area, booking) render inside `<ClientOnly>` — Next 16 forbids reading the current time during prerender.
- Owner pages get the business via `<WithBusiness>`, specialist pages via `<WithSpecialist>`; roles/memberships come from `useMe()` (GET /auth/me), never from local state.
- Next 16 + `cacheComponents`: server components must not call `new Date()`/read request data outside `<Suspense>`; dynamic routes use `generateStaticParams` + `params` read inside a Suspense child (see `app/(app)/book/[slug]/page.tsx`).

## 6. Naming conventions

| Thing | Convention | Example |
| --- | --- | --- |
| Backend files | kebab-case + layer suffix | `appointment.service.ts`, `appointment.repository.ts`, `appointment.routes.ts` |
| React components | PascalCase file + folder | `components/ui/Button/Button.tsx`, `Button.module.scss` |
| Hooks | `useXxx` | `useAppointments.ts` |
| SCSS classes | camelCase | `.cardHeader` |
| Prisma models | PascalCase singular | `Appointment` |
| DB tables / columns | snake_case via `@@map` / `@map` | `appointments.start_at` |
| Enums | UPPER_SNAKE values | `PENDING`, `BUSINESS_OWNER` |
| Env vars | UPPER_SNAKE; browser-exposed ones start with `NEXT_PUBLIC_` | |

## 7. Database rules

- Prisma schema (`backend/prisma/schema.prisma`) is the source of truth. **Every schema change = Prisma migration** (`npm run prisma:migrate`). Never alter tables manually in Supabase.
- UUID primary keys, `createdAt` / `updatedAt` on important entities, explicit foreign keys and indexes.
- Money: `Decimal`, never float. Store currency.
- Timestamps in UTC (`timestamptz`).
- Double booking is prevented at the DB level (PostgreSQL exclusion constraint on specialist + time range), not only in code.
- Only one agent/person owns schema changes at a time.

## 8. API rules

- Base path `/api/v1`, REST, plural nouns.
- Success: `{ "success": true, "data": ..., "message"?: "..." }` — use `sendSuccess()`.
- Error: `{ "success": false, "message": "...", "errors": [{ "path"?, "message" }] }` — produced by the error handler.
- List endpoints are paginated (`page`, `limit` with a max), support filtering/sorting where relevant.
- Every endpoint is documented in `docs/API.md`. Do not invent endpoints that aren't there — add them to the doc first.

## 9. Security rules

- Identity comes only from the verified Supabase JWT (`authenticate` middleware → `req.auth`). Never trust user ids, roles, prices or ownership sent by the client.
- Roles/permissions are read from our database (UserRole, BusinessMembership), not from JWT `user_metadata`.
- `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS: backend only, and only after an explicit authorization check.
- Never log or return secrets, tokens or stack traces in production.
- Validate all input with Zod. Validate uploaded file type and size.
- Staff accounts created by an owner get a random temporary password shown once to the owner; it is never stored or logged.

## 10. Testing requirements

- Backend: Vitest + Supertest in `backend/tests/`. `createApp()` is imported without starting the server.
- Business-critical logic (booking, availability, permissions, reviews, loyalty) must have tests.
- Before finishing a task run in the affected app(s): `npm run typecheck`, `npm run lint`, `npm test` (backend), `npm run build`.

## 11. Environment variables

See `frontend/.env.example` and `backend/.env.example`. Real values live in `frontend/.env.local` and `backend/.env` — never committed. Backend env is validated at startup (`backend/src/config/env.ts`); frontend public env in `frontend/src/lib/env.ts`.

## 12. How to run

```bash
cd backend && npm install && npm run dev     # :5000
cd frontend && npm install && npm run dev    # :3000
```

## 13. What agents must NOT do

- Generate the whole application in one go — work phase by phase (`docs/DEVELOPMENT_ROADMAP.md`) and wait for approval between phases.
- Put business logic in React components or Express controllers.
- Change the DB schema without a migration and an update to `docs/DATABASE.md`.
- Invent endpoints, DB fields or data shapes not described in `docs/`.
- Add Tailwind, shadcn/ui or another styling system (project uses SCSS Modules).
- Install packages without a clear reason; prefer what is already installed.
- Commit `.env` files, keys or credentials; expose service role keys to the browser.
- Rewrite working modules outside the requested scope.
- Edit files in `backend/src/generated/` by hand.
