# Architecture

## System overview

```
┌────────────────────┐   HTTPS + Bearer JWT   ┌──────────────────────┐   Prisma (pooled)   ┌─────────────────────┐
│ Next.js (Vercel)   │ ─────────────────────▶ │ Express API (Render) │ ──────────────────▶ │ Supabase PostgreSQL │
│ frontend/          │ ◀───────────────────── │ backend/  /api/v1    │                     └─────────────────────┘
└─────────┬──────────┘   JSON envelope        └──────────┬───────────┘
          │ sign up / sign in / refresh                  │ getClaims(jwt) / Storage (service role)
          ▼                                              ▼
                         ┌──────────────────────────────────────┐
                         │ Supabase Auth  ·  Supabase Storage   │
                         └──────────────────────────────────────┘
```

- **Frontend** — UI, routing, form validation (UX only), calls the API through one Axios instance (`src/lib/api/client.ts`) and caches server state with TanStack Query. Talks to Supabase directly **only for authentication** (and, where documented, public storage URLs).
- **Backend** — all business logic, authorization, validation, availability, bookings, loyalty, notifications, background jobs.
- **Supabase** — PostgreSQL (accessed by the backend through Prisma), Auth (identity), Storage (media).

## Frontend route map

| Group / layout | Routes | Shell |
| --- | --- | --- |
| `(public)` | `/`, `/search`, `/businesses/[slug]`, `/specialists/[id]`, `/for-business`, `/help`, `/terms`, `/privacy` | Marketplace header (search) + footer |
| `(app)` | `/book/[slug]`, `/customer/*` (appointments, history, favorites, waitlist, loyalty, notifications, profile) | Customer header + footer |
| `(auth)` | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Split screen |
| `owner/` | `/owner`, appointments, calendar, clients, services, team, branches, reviews, waitlist, reports, settings, notifications | Dashboard shell (sidebar) |
| `specialist/` | `/specialist`, calendar, appointments, clients, working-hours, breaks, days-off, profile, notifications | Dashboard shell (sidebar) |

Figma source: 4 desktop frames (home, directory, booking & checkout, business dashboard). Everything else follows the same tokens and components.

## Frontend ↔ backend communication

- REST, base URL `NEXT_PUBLIC_API_URL` (`…/api/v1`).
- Axios request interceptor attaches `Authorization: Bearer <supabase access_token>`.
- Response envelope: `{ success, data, message? }` / `{ success: false, message, errors[] }`. Axios response interceptor normalizes failures into `ApiError`.
- Contract types: `frontend/src/types/api.ts` ⇔ `backend/src/utils/response.ts` + error handler.

## Authentication flow

1. User signs up / signs in via Supabase Auth from the frontend (`@supabase/ssr`, session in cookies).
2. Frontend sends the access token to Express.
3. `authenticate` middleware verifies it with `supabase.auth.getClaims(token)` (local JWKS verification for asymmetric keys, Auth-server check for legacy secrets) and sets `req.auth.supabaseUserId`.
4. Services load the application `User` + roles + business memberships from our DB and authorize the operation.

Details: [AUTHENTICATION.md](AUTHENTICATION.md).

## Backend layers

| Layer | Responsibility | Must not |
| --- | --- | --- |
| `routes/` | URL → middlewares → controller | contain logic |
| `middlewares/` | auth, validation, rate limiting, errors | query domain data (except auth) |
| `controllers/` | read `req.validated` / `req.auth`, call service, `sendSuccess` | contain business rules or Prisma calls |
| `services/` | business rules, authorization, transactions, notifications | build HTTP responses |
| `repositories/` | Prisma queries, accept optional transaction client | contain business rules |
| `validators/` | Zod schemas for body / query / params | — |
| `jobs/` | scheduled / delayed work (reminders, waitlist offers, slot-hold expiry) | depend on a browser being open |

## Error handling

- Expected errors: `throw new AppError(status, message, errors)` (or `AppError.notFound()` etc.).
- `ZodError` → 400 "Validation failed" with per-field errors.
- Unknown errors → logged with Pino, 500 "Internal server error"; message details only outside production.
- Express 5 forwards rejected promises from async handlers to the error handler automatically.

## Logging

Pino + pino-http. Authorization / cookie headers and password / token fields are redacted. Pretty output in development, JSON in production, silent in tests.

## Security middleware

Helmet, CORS restricted to `FRONTEND_URL` (comma-separated list), JSON body limit 100 kb, global rate limit on `/api/v1` plus a stricter limiter for sensitive endpoints, `trust proxy` = 1 for correct client IPs behind Render/Railway.

## Background jobs

Planned (Phase 7): in-process scheduler for reminders, waitlist notifications and expiring slot holds, designed so it can be moved to a queue (e.g. pg-boss on the same Postgres) without changing services. Decision pending.

## External integrations

- Supabase (Auth, Postgres, Storage) — Phase 1–3.
- Payments — none; visits are paid at the studio, see [PAYMENTS.md](PAYMENTS.md).
- Email / push notifications — later; notification service is channel-agnostic.
