# Guyana CPA Childcare Portal (demo)

A working demo of an online portal for the **Childcare and Protection Agency (CPA)**, Ministry of
Human Services and Social Security (MHSSS), Guyana. One web app covers:

- **Childcare centre licensing**: providers apply online; CPA licensing officers review documents,
  run Fire Service and public health checks, schedule assessments and issue full or provisional
  licences (numbered like `CPA-DC-R4-000002`).
- **Assessments**: inspectors record assessment findings against the Minimum Standards.
- **Childcare subsidy**: working parents apply for help with childcare costs at a licensed centre.
- **Public directory**: anyone can find a centre with a current licence, by region and type.
- **Adoption and foster care**: families apply and track online; officers manage the cases.
- **Referrals and child protection**: day and night care referrals, and a view-only child protection
  caseload (fictional data).
- **Administration**: licence fees, licensing rules, Minimum Standards, regions, and a security and
  audit console (hash-chained audit log, data map, access reviews, incidents, suppliers).

This is a demonstration. Fees, ratios, subsidy rules and some process steps are **illustrative** and
are marked as such in code (see "Guyana configuration" below). Seeded people and centres are invented.

## Stack

- Next.js 14 (App Router, TypeScript), Tailwind CSS, shadcn-style components in `src/components/ui/`
- Prisma 5 on **PostgreSQL**
- Cookie-session auth (bcryptjs + jose), zod validation, role allow-lists on every API route

## Setup

Requires Node.js 20+ and Docker.

1. Start Postgres in Docker on port **5433** (choose your own user and password):

   ```bash
   docker run -d --name mhss-childcare-db \
     -e POSTGRES_USER=cpa -e POSTGRES_PASSWORD=<choose-a-password> -e POSTGRES_DB=mhss_childcare \
     -p 5433:5432 postgres:16-alpine
   ```

2. Copy `.env.example` to `.env` and set:
   - `DATABASE_URL="postgresql://cpa:<password>@localhost:5433/mhss_childcare"`
   - `SESSION_SECRET` to a long random string (32+ characters)
   - `DEMO_MODE=true` to show one-click demo sign-in on `/login`

3. Install, create the schema and seed:

   ```bash
   npm install
   npm run db:reset     # creates the tables and loads demo data (wipes this database)
   npm run dev          # http://localhost:4000
   ```

## Run the demo

Quick start on a fresh machine (Node.js 20+, Docker). Replace `<password>` with a password of your own.

```bash
# 1. Postgres in Docker on port 5433
docker run -d --name mhss-childcare-db \
  -e POSTGRES_USER=cpa -e POSTGRES_PASSWORD=<password> -e POSTGRES_DB=mhss_childcare \
  -p 5433:5432 postgres:16-alpine

# 2. Configuration: copy, then edit DATABASE_URL and SESSION_SECRET
cp .env.example .env
#   DATABASE_URL="postgresql://cpa:<password>@localhost:5433/mhss_childcare"
#   SESSION_SECRET=<output of: node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))">
#   DEMO_MODE=true      (one-click demo sign-in on /login)

# 3. Install, create the tables, load demo data, start
npm ci
npm run db:push
npm run db:seed
npm run dev          # http://localhost:4000
```

Check it works (with the dev server running, in a second terminal):

```bash
npm test                                      # unit tests, no database needed
BASE_URL=http://localhost:4000 npm run smoke  # end-to-end checks against the running server
npm run db:reset                              # the smoke test adds records: reset before the demo
```

Production-style run: `npm run build && npm start` (http://localhost:3000). In production the session
cookie is `Secure`, so sign-in needs HTTPS (or `localhost`); set `APP_URL` to the public address when
running behind a reverse proxy.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on http://localhost:4000 |
| `npm run build` / `npm start` | Production build / serve (port 3000 in the Dockerfile) |
| `npm run db:push` | Apply `prisma/schema.prisma` to the database |
| `npm run db:seed` | Load demo data. Safe to re-run: it clears and reloads the demo rows |
| `npm run db:reset` | Force-reset the database, then seed (destructive) |
| `npm run db:studio` | Prisma Studio |
| `npm test` | Unit tests (vitest, no database) |
| `npm run smoke` | End-to-end smoke test against a running server (`BASE_URL`, default http://localhost:4018); writes demo records |

There is no lint script. `npx tsc --noEmit` type-checks the project, and `npm run build` type-checks too.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`:

| Job | What it checks |
|---|---|
| Type check and unit tests | `npx tsc --noEmit`, `npm test` |
| Production build | `npm run build` |
| End-to-end smoke test | Starts a throwaway Postgres, pushes the schema, seeds demo data, serves the production build and runs `npm run smoke` |
| Docker image builds | Builds the `Dockerfile` with the public `node:22-slim` base (not pushed) |
| Dependency audit | `npm audit` on production dependencies; reports only, never blocks |

The workflow needs no repository secrets. Dependabot (`.github/dependabot.yml`) opens weekly update
pull requests for npm packages and GitHub Actions.

The `Dockerfile` defaults to the team's private base image. Elsewhere, build with
`docker build --build-arg BASE_IMAGE=node:22-slim .`

## Demo logins

Password for all: `demo1234`.

| Email | Role (as shown in the portal) | Scope |
|---|---|---|
| `applicant@demo.gov` | Provider | Own applications (Region 4); none after a reset, the default demo provider |
| `centres@demo.gov` | Provider | Own applications (Region 4): licensed Sunrise and three in progress |
| `regulator@demo.gov` | CPA licensing officer | Region 4 |
| `inspector@demo.gov` | Inspector | Regions 4 and 6 |
| `parent@demo.gov` | Parent / guardian | Own subsidy and adoption cases; none after a reset |
| `admin@demo.gov` | MHSSS administrator | All regions, settings, security and audit |

## Roles and region scoping

Guyana's 10 administrative regions (R1 to R10) scope staff work. Licensing officers and inspectors see
only applications, centres, licences, subsidy cases, adoption cases and referrals in the regions they
cover (`src/lib/scope.ts`, `src/lib/subsidy-server.ts`, `src/lib/adoption.ts`). Administrators see all
regions. Providers and parents see only their own records.

## Where things live

| Path | Contents |
|---|---|
| `src/app/applicant` | Provider portal: apply, upload documents, track, pay the licence fee |
| `src/app/regulator` | CPA staff console: applications, assessments, licences, centres, adoption, referrals, child protection, police clearances, compliance, subsidy, reports |
| `src/app/inspector` | Inspector workspace: schedule, assessments, history |
| `src/app/parent` | Parent portal: subsidy, adoption and foster care links |
| `src/app/adoption` | Adoption information, application form and tracker |
| `src/app/admin` | Settings and the security and audit console (`/admin/compliance`) |
| `src/app/search` | Public directory of licensed centres |
| `src/app/api` | Route handlers: `applications`, `auth`, `caps` (subsidy), `documents`, `inspections`, `adoption`, `referrals` |
| `prisma/schema.prisma`, `prisma/seed.ts` | Data model and demo data (`prisma/seed-compliance.ts` for the security console) |
| `docs/APPLICATION_GUIDE.md` | How each workflow works |

## Guyana configuration

- `src/lib/guyana.ts`: regions, licence types and codes, `CONFIG_DEFAULTS` (licence validity,
  provisional period, subsidy amount and period, illustrative licence fees) and illustrative
  staff-to-child ratios. Live values are seeded into the `StateConfig` table and read through
  `src/lib/config.ts`; administrators view them under Settings.
- `src/lib/statuses.ts`: licence application statuses and allowed transitions.
- `src/lib/subsidy.ts`: subsidy rules and statuses. `src/lib/adoption-statuses.ts`: adoption and
  foster stages (draft, pending CPA confirmation).
- `src/lib/roles.ts`: Guyana role labels. `src/lib/format.ts`: G$ amounts and `dd MMM yyyy` dates.
- `src/lib/compliance/`: audit log, data map, control catalogue. Field-level encryption is a
  placeholder only and is shown as "Planned" in the console.
