# Supabase

## Project setup

1. Create a dedicated Supabase project for Slotly (choose the region closest to users).
2. **Project Settings → API**: copy Project URL, anon/publishable key, service role key.
3. **Project Settings → Database → Connection string**: copy the *Transaction pooler* (port 6543) and *Session pooler / Direct* (port 5432) URIs.
4. Fill `backend/.env` and `frontend/.env.local` (see below).

> Status: using the existing project **practice** (ref `fpikciapietayqpbgcug`, region ap-southeast-1).
> `frontend/.env.local` is filled. `backend/.env` is complete (DB connection strings + secret key in `SUPABASE_SERVICE_ROLE_KEY`; new `sb_secret_…` keys work there).
> Auth → URL Configuration must include `http://localhost:3000/**` for password reset links.

## PostgreSQL + Prisma

| Variable | Connection | Used by |
| --- | --- | --- |
| `DATABASE_URL` | Transaction pooler, `:6543`, `?pgbouncer=true` | Running app (`src/config/prisma.ts`, via `@prisma/adapter-pg`) |
| `DIRECT_URL` | Session pooler or direct, `:5432` | Prisma CLI — migrations (`prisma.config.ts`) |

- Prisma 7: CLI settings in `backend/prisma.config.ts`, client generated to `backend/src/generated/prisma` (`npm run prisma:generate`, also on `postinstall`).
- Schema changes only via `npm run prisma:migrate` (dev) / `npm run prisma:deploy` (prod).
- Extensions needed later: `btree_gist` (exclusion constraint against overlapping appointments) — added through a migration.

## Auth

- Email + password, email confirmation **off** (Auth → Sign In / Providers → Email → "Confirm email"), password recovery via Supabase. `/verify-email` stays only as a fallback if confirmation is switched back on.
- **Authentication → URL Configuration**: Site URL = frontend URL; add `http://localhost:3000/**` and production URLs to Redirect URLs.
- Prefer asymmetric JWT signing keys (**Authentication → Signing keys**) so the backend verifies tokens locally via JWKS (`getClaims`).
- Application users are mirrored into our `User` table keyed by `supabaseUserId` (Phase 2).

## Storage buckets

| Bucket | Public | Content |
| --- | --- | --- |
| `business-images` | yes | logos, covers, gallery |
| `service-images` | yes | service photos |
| `specialist-images` | yes | specialist photos |
| `avatars` | yes | user avatars |

Created on `practice` by `backend/supabase/storage.sql` (idempotent — run it on new projects). Limits are set on the buckets themselves: jpeg/png/webp only, 5 MB (avatars 2 MB). Objects are stored as `<ownerId>/<uuid>.<ext>`. There are no client write policies: uploads go through `POST /api/v1/uploads`, which checks permissions and magic bytes and then writes with the secret key. Private files (if ever needed) must use signed URLs.

## RLS

- All app data goes through Express + Prisma (connects as a privileged DB role → RLS not applied). Backend authorization is therefore mandatory.
- Enable RLS on every table in the `public` schema anyway, with **no** policies for `anon`/`authenticated` unless a table is intentionally exposed to the Supabase client. This blocks direct access via the public anon key.
- Storage policies: public read for public buckets; no direct client writes (writes via backend).

## Environment variables

Frontend (`frontend/.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL`.

Backend (`backend/.env`): `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_URL`, `PORT`, `NODE_ENV`, `LOG_LEVEL`.

`SUPABASE_SERVICE_ROLE_KEY` and DB passwords must never appear in frontend code or `NEXT_PUBLIC_*` variables.
