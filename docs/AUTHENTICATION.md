# Authentication

> Phase 1 contains the building blocks; full flows are implemented in Phase 2.

## Supabase Auth setup

Email + password provider, **email confirmation disabled** (sign-up returns a session immediately), Site URL / Redirect URLs configured (see [SUPABASE.md](SUPABASE.md)).

## Frontend

- `src/lib/supabase/client.ts` — browser client (`createBrowserClient`) for Client Components.
- `src/lib/supabase/server.ts` — server client (`createServerClient` with `cookies()`), for Server Components / Actions / Route Handlers.
- Phase 2: `src/proxy.ts` (Next 16 replacement for `middleware.ts`) refreshes the session cookie and redirects unauthenticated users away from `/customer`, `/owner`, `/specialist`.
- Flows: sign up (one password field, no confirmation email) → straight to `/account` (customer) or `/owner` onboarding (owner); sign in; sign out; forgot password → reset link → update password.
- Signed-out visitors: `proxy.ts` sends every page to `/register` (with `?next=` for deep links) except `/register`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`, `/terms`, `/privacy`; static assets are excluded by the matcher. Browsing the catalog requires an account.
- Role areas (UX routing only, the API still authorises every call): owners/managers land in `/owner`, specialists in `/specialist`, everyone else in `/customer`. Staff who open any other page (home, catalog, studio pages, booking, customer area) are redirected to their dashboard by `StaffGuard` in the root layout; only `/help`, `/terms`, `/privacy` stay open to them; a specialist opening `/owner` or an owner opening `/specialist` is sent to their own area (`DashboardShell`). An owner who signed up as "Я владелец бизнеса" but has no studio yet is routed to `/owner` onboarding via the sign-up hint `requested_account_type` (routing only, grants nothing).

## Backend token verification

`backend/src/middlewares/authenticate.ts`:

1. Reads `Authorization: Bearer <token>`.
2. `supabase.auth.getClaims(token)` — verifies the JWT (JWKS for asymmetric keys, Auth server for legacy secret).
3. Sets `req.auth = { supabaseUserId, email }`; otherwise `401`.

There is no second auth system — no custom access/refresh tokens.

## User profile synchronization (Phase 2)

`GET /api/v1/auth/me`: finds `User` by `supabaseUserId`; creates it on first call (upsert) from verified claims. Roles are stored in `UserRole`; new users get `CUSTOMER`.

## Role assignment

- Never from the request body or `user_metadata` (user-editable).
- `BUSINESS_OWNER` — granted when a user creates a business (server-side).
- `SPECIALIST` — granted when an owner adds/invites the user as an employee.

## Route protection

- Frontend: `proxy.ts` + role-aware layouts (UX only).
- Backend: `authenticate` on every protected route + role/membership checks in services (authoritative).
