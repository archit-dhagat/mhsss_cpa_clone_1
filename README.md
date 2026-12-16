# Aegis MVP — Child Care Licensing Platform

A working demo of the Aegis platform: **applicant portal**, **regulator console**, and **public license directory** for child care licensing.

## Stack

- **Next.js 14** (App Router, TypeScript) — frontend & API routes
- **Tailwind CSS** + custom design system
- **Prisma** + **SQLite** (file-based; zero DB setup)
- **bcryptjs** + **jose** for cookie-session auth
- **Lucide** icons

## Run it

```powershell
npm install
npm run db:reset    # creates schema + seeds demo data
npm run dev         # starts on http://localhost:3000
```

Open http://localhost:3000 and pick a persona, or sign in directly with one of the demo accounts.

## Demo accounts

| Email | Password | Role | Persona |
|---|---|---|---|
| `applicant@demo.gov` | `demo1234` | APPLICANT | Maria Chen — has 4 applications across statuses |
| `regulator@demo.gov` | `demo1234` | REGULATOR | Patricia Williams — reviews applications, schedules, issues |
| `inspector@demo.gov` | `demo1234` | INSPECTOR | Michael Johnson — runs inspections |
| `admin@demo.gov` | `demo1234` | ADMIN | System admin |

## Demo storyline

The seed data is designed for a 5-minute customer demo:

1. **Public** — Open `/search`, find Bright Horizons Learning Center.  Show the public detail page (`/search/[id]`) with license #, capacity, last inspection.
2. **Applicant (Maria Chen)** — Sign in. Show 4 applications across statuses:
   - **DRAFT** — work-in-progress (Chen Family Daycare)
   - **SUBMITTED** — submitted, awaiting triage (Sunshine Family Home)
   - **INSPECTION_SCHEDULED** — inspection booked (Tiny Tots Academy)
   - **LICENSE_ISSUED** — paid & active (Acorn Early Learning)
3. **Applicant — new application** — Walk through the multi-step wizard. Save a draft.
4. **Regulator (Patricia Williams)** — Sign in. Dashboard shows pipeline KPIs.
5. **Regulator — Triage queue** — Open the SUBMITTED application; click "Start review"; review documents; approve.
6. **Regulator — Schedule inspection** — On an APPROVED application, schedule the inspection.
7. **Regulator — Record inspection outcome** — On INSPECTION_SCHEDULED, mark passed.
8. **Regulator — Issue license** — On INSPECTION_COMPLETE, click "Issue license" → license number generated, fee charged.
9. **Applicant returns** — Sees the new license, pays the fee.
10. **Public** — Refresh the directory; the new facility now appears.

## Repo layout

```
mvp-app/
├── prisma/
│   ├── schema.prisma     # data model (Facility, Application, Document, Inspection, License, …)
│   └── seed.ts           # demo data
├── src/
│   ├── app/
│   │   ├── page.tsx                   # landing
│   │   ├── login/                     # auth pages
│   │   ├── register/
│   │   ├── applicant/                 # applicant portal
│   │   ├── regulator/                 # regulator console
│   │   ├── search/                    # public directory
│   │   └── api/                       # route handlers (REST)
│   ├── components/                    # AppShell, ProgressTrack, Timeline, DocumentChecklist, …
│   └── lib/                           # db, session, auth, statuses, documents, format, cn
├── package.json
└── README.md
```

## Status machine

```
DRAFT
  ↓ submit
SUBMITTED
  ↓ regulator claims
UNDER_REVIEW
  ↓ approve  / request docs / deny
APPROVED  / DOCS_REQUESTED  / DENIED
  ↓ schedule
INSPECTION_SCHEDULED
  ↓ record outcome
INSPECTION_COMPLETE  / PLAN_OF_CORRECTION
  ↓ issue license
LICENSE_ISSUED
```

See `src/lib/statuses.ts` for the full transition table.

## Production-readiness gaps (intentional, for a demo)

- File uploads store **filenames only**, not bytes. Real impl: S3/Azure Blob with virus scanning.
- Auth is cookie-session with HMAC JWT. Real impl: OIDC SSO (Login.gov/Okta), MFA, account lockout.
- Notifications are timeline-only. Real impl: email + SMS via SendGrid/Twilio.
- No background-check pipeline integration (deferred to Phase 1.5).
- No payments processor — "Pay fee" is a demo button. Real impl: Paypoint / Stripe Gov.
- Single-tenant SQLite. Real impl: Postgres with `tenant_id` row-level security.
- No rate limiting, audit log retention, or PII encryption-at-rest.

## Reset the demo

```powershell
npm run db:reset
```

This drops & recreates the SQLite DB and re-seeds.
