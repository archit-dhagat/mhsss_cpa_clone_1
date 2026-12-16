# Aegis MVP — child care licensing platform (mhss_childcare)

Next.js 14 (App Router, TypeScript) app with an applicant portal, regulator console, inspector
workspace, parent CAPS (subsidy) portal, admin/compliance console and public license directory.
Prisma ORM over **PostgreSQL** (`DATABASE_URL`), cookie-session auth (bcryptjs + jose), Tailwind, zod.

Note: README.md is partly out of date — it says SQLite and port 3000, but `prisma/schema.prisma`
uses `postgresql` and `npm run dev` serves on port 4000 (the Dockerfile exposes 3000 for `npm start`).

## Commands

- `npm run dev` — dev server on http://localhost:4000
- `npm run build` / `npm start`
- `npm run db:push` / `npm run db:seed` / `npm run db:reset` (destructive: force-resets the DB) / `npm run db:studio`
- No test or lint script is defined.

## Layout

- `prisma/schema.prisma` — data model (~51 models); `prisma/seed.ts` — demo data
- `src/app/<role>/` — pages per role: `applicant`, `regulator`, `inspector`, `parent`, `admin`, `public`, `search`
- `src/app/api/` — REST route handlers: `applications`, `auth`, `caps`, `documents`, `inspections`, `nieer`
- `src/lib/` — `db`, `session`, `auth`, `statuses` (application status machine / transition table),
  `documents`, `nieer*`, `format`, `reference`; `src/lib/compliance/` — audit, classification, controls,
  encryption, pci, pii
- `src/components/` — AppShell, ProgressTrack, Timeline, DocumentChecklist, StatusBadge, NieerScorecard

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
