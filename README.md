# Slotly

Fullstack appointment booking and business management platform for customers, business owners and specialists.

| App | Stack | Port |
| --- | --- | --- |
| `frontend/` | Next.js 16 (App Router), React 19, TypeScript, SCSS Modules, TanStack Query, Axios, React Hook Form, Zod, date-fns | 3000 |
| `backend/` | Node.js, Express 5, TypeScript (ESM), PostgreSQL via `pg` (plain SQL), Zod, JWT + bcrypt, Helmet, CORS, express-rate-limit, Pino | 5000 |

Database: **PostgreSQL** (hosted on Supabase, used as a plain Postgres server).

## Architecture

- **Data access** — hand-written SQL in `backend/src/repositories/`, no ORM. Multi-step writes run in transactions (`transaction()` in `src/config/db.ts`).
- **Double booking protection** — a PostgreSQL exclusion constraint on the appointments table, so two overlapping bookings for one specialist cannot both be saved even under concurrent requests.
- **Migrations** — plain `.sql` files in `backend/db/migrations/`, applied in order and tracked in the `schema_migrations` table.
- **Auth** — email + password. Passwords are stored as bcrypt hashes; the session is a JWT in an `httpOnly`, `SameSite=Lax` cookie. Login is rate limited.
- **Images** — uploaded photos are validated by their file signature (JPEG, PNG, WebP) and stored in the `images` table (`bytea`); `GET /api/v1/images/:id` serves them with long-lived cache headers.
- **Same-origin API** — the frontend calls `/api/v1/*` and Next.js rewrites it to the backend (`API_URL`), so the session cookie is first-party.

## Requirements

- Node.js ≥ 20.19 (developed on Node 24)
- npm ≥ 10
- A PostgreSQL 15+ database (for example, a free Supabase project)

## Getting started

```bash
# 1. Install (each app is independent — no root workspace)
cd backend && npm install
cd ../frontend && npm install

# 2. Environment
cp backend/.env.example backend/.env          # DATABASE_URL, DIRECT_URL, JWT_SECRET
cp frontend/.env.example frontend/.env.local  # API_URL

# 3. Database
cd backend
npm run db:migrate       # create tables
npm run db:seed          # categories
npm run db:seed:demo     # optional: demo studios, services and specialists

# 4. Run
cd backend && npm run dev      # http://localhost:5000/api/v1/health
cd frontend && npm run dev     # http://localhost:3000
```

### Run with Docker

The only requirement is Docker. Compose starts PostgreSQL 17, applies migrations, seeds categories and starts both apps. No `.env` files are needed.

```bash
docker compose up -d --build                             # http://localhost:3000
docker compose run --rm migrate npm run db:seed:demo     # optional: demo data
docker compose down                                      # stop (add -v to wipe the database)
```

| Service | What it does |
| --- | --- |
| `db` | PostgreSQL 17; data is kept in the `pgdata` volume |
| `migrate` | Runs `db:migrate` and `db:seed` once, then exits |
| `backend` | Express API; started after the migrations finish |
| `frontend` | Next.js; sends `/api/v1/*` to `backend` |

Backend settings for Docker are in `docker.env` (local values only, not for production).

### Demo accounts

After `npm run db:seed:demo` (password `slotly2026`, or `DEMO_PASSWORD` if set):

| Role | Email |
| --- | --- |
| Business owner | `owner@slotly.demo` |
| Specialists | `demo.master.1@example.com` … `demo.master.8@example.com` |

## Scripts

| | backend | frontend |
| --- | --- | --- |
| Dev server | `npm run dev` | `npm run dev` |
| Build | `npm run build` | `npm run build` |
| Typecheck | `npm run typecheck` | `npm run typecheck` |
| Lint | `npm run lint` | `npm run lint` |
| Database | `db:migrate`, `db:seed`, `db:seed:demo`, `db:reset -- --yes` (drops all data) | — |

## Deployment

- **Backend** (e.g. Render): set `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `FRONTEND_URL`, `NODE_ENV=production`; run `npm run db:migrate` before start.
- **Frontend** (e.g. Vercel): set `API_URL` to the backend URL.
