# Security

## Implemented (Phase 1)

| Control | Where |
| --- | --- |
| Security headers (Helmet), `x-powered-by` disabled | `backend/src/app.ts` |
| CORS allow-list from `FRONTEND_URL` | `backend/src/app.ts` |
| Global rate limit on `/api/v1` (300 req / 15 min / IP), strict limiter available (20 / min) | `backend/src/middlewares/rate-limit.ts` |
| JSON body limit 100 kb | `backend/src/app.ts` |
| Zod validation middleware | `backend/src/middlewares/validate.ts` |
| Supabase JWT verification | `backend/src/middlewares/authenticate.ts` |
| Safe error responses (no stack traces / internals in production) | `backend/src/middlewares/error-handler.ts` |
| Log redaction of auth headers, cookies, passwords, tokens | `backend/src/config/logger.ts` |
| Env validation at startup; secrets only in git-ignored `.env` | `backend/src/config/env.ts` |

## Authorization model (Phase 2+)

- Identity: verified Supabase JWT only.
- Roles: `UserRole` table. Business/branch access: `BusinessMembership`. Every service method checks ownership/membership for the target resource.
- Specialists see only their own appointments and the customer data needed for them.

## Never trust from the client

User ids, roles, ownership, prices, discounts, availability, loyalty balances.

## RLS & service role

Backend uses Prisma (privileged DB role) and `SUPABASE_SERVICE_ROLE_KEY` for Storage admin — both bypass RLS, so backend authorization is mandatory. RLS is enabled on all public tables with no client policies, so the anon key can't read app data directly. See [SUPABASE.md](SUPABASE.md).

## File uploads

Allowed MIME types (jpeg/png/webp), size limit, unique object names, upload/delete only through the backend after ownership checks.

## Payments

None — Slotly takes no payments and handles no card data. See [PAYMENTS.md](PAYMENTS.md).

## Staff accounts

An owner/manager adding a specialist without a Slotly account triggers `supabase.auth.admin.createUser` (secret key, backend only) **after** the business-role check. The temporary password is 12 characters from `crypto.randomInt`, returned once in the response, never stored or logged; the specialist changes it under «Профиль → Сменить пароль». Linking by email on sign-up was rejected on purpose: with email confirmation off, anyone could register that email and take over the specialist's access.
