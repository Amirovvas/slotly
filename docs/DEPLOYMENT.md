# Deployment

> Finalized in Phase 8.

## Frontend — Vercel

- Root directory: `frontend`. Build: `npm run build`.
- Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` (production API URL).

## Backend — Render or Railway

- Root directory: `backend`. Build: `npm ci && npm run build` (postinstall runs `prisma generate`). Start: `npm start`.
- Pre-deploy / release command: `npm run prisma:deploy`.
- Env: all variables from `backend/.env.example`, `NODE_ENV=production`, `FRONTEND_URL` = production frontend origin(s).
- Health check path: `/api/v1/health`.

## Supabase

Production project separate from development. Add production frontend URL to Auth Redirect URLs.

## Docker

Planned: `backend/Dockerfile` + `docker-compose.yml` for local development (not yet created).
