# Guyana CPA Childcare Portal (mhss_childcare)

Next.js 14 (App Router, TypeScript) demo portal for Guyana's Childcare and Protection Agency (MHSSS):
provider licensing portal, CPA staff console, inspector workspace, parent portal (childcare subsidy,
adoption and foster care), admin settings with a security and audit console, and a public directory
of licensed centres. Prisma ORM over **PostgreSQL** (`DATABASE_URL`; local Docker Postgres on port
5433), cookie-session auth (bcryptjs + jose), Tailwind, zod.

## Commands

- `npm run dev` — dev server on http://localhost:4000 (the Dockerfile serves `npm start` on 3000)
- `npm run build` / `npm start`
- `npm run db:push` / `npm run db:seed` (re-runnable) / `npm run db:reset` (destructive: force-resets the DB) / `npm run db:studio`
- `npm test` (vitest unit tests, no DB) and `npm run smoke` (end-to-end against a running server, `BASE_URL`); no lint script. `npx tsc --noEmit` and `npm run build` type-check.

## Layout

- `prisma/schema.prisma` — data model; `prisma/seed.ts` (+ `seed-compliance.ts`) — demo data
- `src/app/<area>/` — `applicant` (provider), `regulator` (CPA staff), `inspector`, `parent`, `adoption`,
  `admin` (settings + `compliance` security console), `search` (public directory), `public`, `help`, `login`, `register`
- `src/app/api/` — route handlers: `applications`, `auth`, `caps` (subsidy), `documents`, `inspections`,
  `adoption`, `referrals`; every route uses a `requireRole([...])` allow-list
- `src/lib/` — `guyana` (regions, licence types, config defaults), `config`, `statuses` (licence
  application status machine), `licensing`, `licence-status`, `scope` (region scoping), `search`,
  `subsidy` / `subsidy-server`, `adoption` / `adoption-statuses`, `referrals`, `protection`, `roles`,
  `format` (G$, dates), `safe-next`, `session`; `src/lib/compliance/` — audit (hash chain),
  classification, controls, encryption (placeholder), pci, pii
- `src/components/` — `ui/` design-system components, `staff/`, `subsidy/`, `landing/`, AppShell, ProgressTrack

## Secrets

`.env` / `.env.*` are gitignored; only `.env.example` is committed. Never print `SESSION_SECRET` or `DATABASE_URL` values.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
