# Slotly

Fullstack appointment booking and business management platform for customers, business owners and specialists.

| App | Stack | Port |
| --- | --- | --- |
| `frontend/` | Next.js 16 (App Router), React 19, TypeScript, SCSS Modules, TanStack Query, Axios, React Hook Form, Zod, date-fns, Supabase SSR | 3000 |
| `backend/` | Node.js, Express 5, TypeScript (ESM), Prisma 7 (`@prisma/adapter-pg`), Zod, Helmet, CORS, express-rate-limit, Pino, Vitest + Supertest | 5000 |

Database, auth and storage: **Supabase** (PostgreSQL, Auth, Storage).

## Requirements

- Node.js ≥ 20.19 (developed on Node 24)
- npm ≥ 10
- A Supabase project (see [docs/SUPABASE.md](docs/SUPABASE.md))

## Getting started

```bash
# 1. Install (each app is independent — no root workspace)
cd backend && npm install      # also runs `prisma generate`
cd ../frontend && npm install

# 2. Environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# fill in Supabase URL / keys / connection strings

# 3. Run
cd backend && npm run dev      # http://localhost:5000/api/v1/health
cd frontend && npm run dev     # http://localhost:3000
```

## Scripts

| | backend | frontend |
| --- | --- | --- |
| Dev server | `npm run dev` | `npm run dev` |
| Build | `npm run build` | `npm run build` |
| Typecheck | `npm run typecheck` | `npm run typecheck` |
| Lint | `npm run lint` | `npm run lint` |
| Tests | `npm test` | — |
| Prisma | `npm run prisma:migrate`, `prisma:generate`, `prisma:studio` | — |

## Documentation

- [AGENTS.md](AGENTS.md) — rules for anyone (human or AI) changing this code
- [CLAUDE.md](CLAUDE.md) — Claude Code specific instructions
- [docs/](docs/) — architecture, database, API, auth, security, booking, Supabase, deployment, roadmap
