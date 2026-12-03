# CLAUDE.md

Instructions for Claude Code working on Slotly.

@AGENTS.md

## Before making changes

1. Read `AGENTS.md` (imported above) — it is the source of truth for architecture and rules.
2. Read the relevant docs in `docs/` for the feature you touch (e.g. `BOOKING_SYSTEM.md` before availability/appointments, `AUTHENTICATION.md` before auth/roles).
3. Inspect existing code before creating new files — reuse existing components, services, utilities and patterns.
4. For frontend work, read the relevant Next.js 16 guide in `frontend/node_modules/next/dist/docs/` — APIs differ from older Next.js.
5. For layout work, follow the supplied Figma design exactly; take tokens (colors, typography, spacing, radii) from Figma into `frontend/src/styles/abstracts/_variables.scss` rather than hard-coding values.

## While working

- Follow existing conventions; don't rewrite working modules unnecessarily.
- Don't invent API endpoints or database fields — if something is missing, propose it and update the docs.
- Don't change the database schema without updating `prisma/schema.prisma`, creating a migration and updating `docs/DATABASE.md`.
- Don't install packages without a clear reason (state it).
- Never expose secrets; never read or print `.env` values into the conversation.
- Stay within the requested scope and phase.

## After making changes

- Run the relevant checks in the affected app: `npm run typecheck`, `npm run lint`, `npm test` (backend), `npm run build`.
- Update documentation when architecture, API contracts or business logic change (including `docs/DEVELOPMENT_ROADMAP.md` progress).
- Report: which files changed, which checks ran and their results, what is incomplete, and any assumptions made.
