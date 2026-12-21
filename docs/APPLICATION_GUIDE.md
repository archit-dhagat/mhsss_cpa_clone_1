# Guyana CPA Childcare Portal: how the application works

A guide to the codebase and its workflows, written from the source. Where code and other documents
disagree, this follows the code. Values marked **illustrative** are demo placeholders, not published
CPA rules.

---

## 1. What it is

A demo portal for the **Childcare and Protection Agency (CPA)** of the Ministry of Human Services and
Social Security (MHSSS), Guyana. One codebase serves these audiences:

| Audience | URL area | Who they are | Demo login |
|---|---|---|---|
| Public | `/`, `/search`, `/adoption`, `/help` | Anyone finding a licensed centre or reading about adoption | (none) |
| Provider | `/applicant` | Someone opening or running a childcare centre | `applicant@demo.gov` (no applications yet; the default) or `centres@demo.gov` (owns Sunrise and three applications in progress) |
| CPA licensing officer | `/regulator` | CPA staff for their regions | `regulator@demo.gov` |
| Inspector | `/inspector` | Field staff who carry out assessments | `inspector@demo.gov` |
| Parent / guardian | `/parent`, `/adoption/apply`, `/adoption/track` | Families: subsidy, adoption and foster care | `parent@demo.gov` (no cases yet) |
| MHSSS administrator | `/admin` (and all of `/regulator`) | Settings, security and audit, all regions | `admin@demo.gov` |

Password for every demo account: `demo1234`. With `DEMO_MODE=true`, `/login` shows one-click demo
sign-in.

---

## 2. The stack

```
Browser ── Next.js 14 App Router (server components + client forms)
              │
              ├── src/app/api/**  route handlers, each with requireRole([...]) + region checks
              │
              └── Prisma 5 ── PostgreSQL (local Docker on port 5433)
```

- Sessions: signed JWT in an HTTP-only cookie (`src/lib/session.ts`), passwords hashed with bcrypt.
- Styling: Tailwind with CSS variables in `src/app/globals.css`; shared components in `src/components/ui/`.
- Configuration: defaults in `src/lib/guyana.ts`, live values in the `StateConfig` table read via
  `src/lib/config.ts`.

---

## 3. Roles and region scoping

- Guyana's 10 regions (R1 to R10) are seeded as `Region` rows. Each staff user covers one or more regions.
- **Licensing officers** (`REGULATOR`) and **inspectors** see only records in their regions:
  applications, centres, licences and assessments (`src/lib/scope.ts`), subsidy cases by the chosen
  centre's region (`src/lib/subsidy-server.ts`), adoption cases and referrals by region
  (`src/lib/adoption.ts`).
- **Administrators** see all regions. **Providers** and **parents** see only their own records.
- Out-of-scope records return "Not found", so their existence is not revealed.
- Role labels shown in the UI come from `src/lib/roles.ts` (for example `REGULATOR` is shown as
  "CPA licensing officer").

---

## 4. Workflows

### A. Licensing a childcare centre

Licence types: day care (`DC`), night care (`NC`) and home-based (`HB`). Licence numbers follow
`CPA-<type>-<region>-<sequence>`, for example `CPA-DC-R4-000002`, from an atomic per-type, per-region
sequence (`src/lib/licensing.ts`).

Status flow (`src/lib/statuses.ts`):

```
DRAFT → SUBMITTED → UNDER_REVIEW ⇄ DOCS_REQUESTED
      → EXTERNAL_CHECKS (Guyana Fire Service + public health)
      → REGISTERED
      → ASSESSMENT_SCHEDULED
      → ASSESSMENT_COMPLETE → LICENSED (12 months)
      → COMPLIANCE_NOTICE  → re-assessment, or PROVISIONAL (up to 3 months)
      → REFUSED
PROVISIONAL → re-assessment → LICENSED (same number);  LICENSED / PROVISIONAL → REVOKED
```

1. **Provider** (`/applicant/apply`): fills in the centre details, region and licence type, uploads
   the required documents (`src/lib/documents.ts`: photo ID, ownership or lease, ECD certification,
   police clearance and so on) and submits.
2. **Officer** (`/regulator/applications/[id]`): starts the review, accepts or rejects each document,
   and can request documents (the provider resubmits). Then records the Fire Service and public
   health checks; when both pass the centre is registered.
3. **Officer** schedules the assessment and assigns an inspector who covers the region (or an
   inspector schedules it for themselves).
4. **Inspector** (`/inspector/assessments/[id]`) records findings against the Minimum Standards and an
   outcome: passed, or passed with deficiencies (compliance notice), or failed.
5. **Officer** issues a full licence (from "Assessment complete") or a provisional licence (from
   "Assessment complete" or "Compliance notice"). A provisional licence is upgraded in place after a
   successful re-assessment. The provider's tracker shows a provisional licence as its own step,
   "Provisional licence", in progress rather than complete.
6. **Provider** pays the licence fee (mock payment; fee amounts are illustrative, set under
   Admin → Licence fees).

Licence validity is computed on read (`src/lib/licence-status.ts`): a licence past its expiry shows as
expired everywhere without a scheduled job.

### B. Childcare subsidy

For working parents, paid to the licensed centre they choose. Amount and period come from config
(`SUBSIDY.AMOUNT_PER_CHILD_GYD`, `SUBSIDY.PERIOD_MONTHS`); the child limit, age limit and renewal window
are illustrative (`src/lib/subsidy.ts`).

```
SUBMITTED → UNDER_REVIEW → APPROVED → ENDED (period over)
                         → DECLINED (with a reason)
```

1. **Parent** (`/parent/subsidy/apply`): enters work details, adds children, picks a licensed centre,
   uploads ID, proof of work and birth certificates, and submits.
2. **Officer** (`/regulator/subsidy/[id]`): works through the eligibility checklist, then approves or
   declines. Approval snapshots the award (G$ per child × children) and sets the period.
3. **Parent** sees the award and can renew near the end of the period.

Reports (`/regulator/reports`) show the total awarded for the officer's regions.

### C. Public directory

`/search` lists centres with a **current** licence: the licence is active (not revoked) and not past
its expiry date, and the centre is open (`src/lib/search.ts`). Filters: name or town, region, licence
type. `/search/[id]` shows the centre's licence and the date and outcome of its latest assessment
(inspector notes stay internal). Expired provisional licences and revoked licences do not appear.

### D. Adoption and foster care

Information page: `/adoption`. Applying and tracking need a parent / guardian account.

- `/adoption/apply?type=adoption|foster`: online version of CPA Form A, with medical certificates
  (Form B) recorded by file name.
- `/adoption/track`: the family's applications and their current stage.
- Signed-out visitors to either page go to `/login?role=PARENT&next=…` and return after signing in.
  `/register?intent=adoption|foster` creates a parent account and goes straight to the form.

Stages (`src/lib/adoption-statuses.ts`, **draft, pending CPA confirmation**):

```
Adoption: SUBMITTED → SCREENING → ASSESSMENT → BOARD_REVIEW → APPROVED → COURT_PENDING → ORDER_GRANTED → CLOSED
                                               BOARD_REVIEW → DEFERRED / REJECTED
Foster:   SUBMITTED → SCREENING → ASSESSMENT → APPROVED → APPROVED_CARER → CLOSED
```

Officers manage cases at `/regulator/adoption` and `/regulator/adoption/[id]`: move the stage, record
the home study, board decision and court order, and add notes (API: `src/app/api/adoption/**`).

### E. Day and night care referrals

`/regulator/referrals`: an officer records a referral for a child (care type, reason and source are
illustrative lists in `src/lib/referrals.ts`), then places the child with a licensed centre of the right
type in the region (night care referrals match night care centres), or closes the referral.
Status: `OPEN → PLACED | CLOSED`. A licensed night care centre is seeded in Region 4 for the demo.

### F. Child protection (view only)

`/regulator/protection`: a read-only caseload of fictional cases (intake, investigating, support at
home, foster placement, children's home, closed) with category, source and risk level
(`src/lib/protection.ts`). There are no write endpoints.

### G. Other staff pages

- `/regulator/background-checks`: police clearances for centre staff.
- `/regulator/enforcement`: compliance cases against centres.
- `/regulator/facilities`: centres in the officer's regions, one row per centre with its licence, expiry and fee, filtered by licensed, provisional, expiring (within 90 days), fee unpaid, suspended or closed, and no licence. `/regulator/licenses` redirects here.

### H. Administration and security

Settings (`/admin`): licence fees, licensing rules (ratios and space, illustrative), Minimum Standards
and regions with staff coverage. These pages are view-only.

Security and audit (`/admin/compliance`):

- **Audit log**: sign-ins, document reviews, status changes, licence issues and payments are written by
  `src/lib/compliance/audit.ts`. Each row is SHA-256 chained to the previous one; the page re-verifies
  the chain on every load. Personal data in logged values is masked first (`pii.ts`).
- **Controls**: a neutral catalogue by area (data protection, access, audit, incidents, suppliers,
  change control, backup and hosting) with an honest status: in place, started or planned. Field-level
  encryption is a placeholder in code and is shown as "Planned". Review against Guyana's Data
  Protection Act 2023 is listed as a planned item.
- **Data map, action plan, incidents, suppliers, access reviews, change control**: demo registers
  seeded by `prisma/seed-compliance.ts`.

---

## 5. Security gates

- Every API route except the public sign-in, registration and sign-out routes starts with
  `requireRole([...])`, then checks ownership or region before reading the record; failures return
  401, 403 or 404.
- Status changes go through the transition table; transitions that create records (submit, schedule
  assessment, issue licence, record outcome) only happen through their own endpoints.
- `?next=` after sign-in accepts only same-site paths starting with a single `/` (`src/lib/safe-next.ts`);
  logout redirects use the same check.

---

## 6. A demo tour

| Step | Login | Do this | Workflow |
|---|---|---|---|
| 1 | (none) | `/search`: filter Region 4, open Sunrise Day Care Centre | C |
| 2 | applicant@demo.gov | Empty dashboard: start a new application | A |
| 2b | centres@demo.gov | Dashboard: open Sunrise (licensed) and an application in progress, with its tracker | A |
| 3 | regulator@demo.gov | Applications: review documents, record checks, schedule an assessment | A |
| 4 | inspector@demo.gov | Open an assigned assessment, add a finding, record the outcome | A |
| 5 | regulator@demo.gov | Issue a full or provisional licence; open Little Explorers to see a provisional licence | A |
| 6 | parent@demo.gov | Apply for the childcare subsidy | B |
| 7 | regulator@demo.gov | Childcare subsidy: approve or decline a case | B |
| 8 | parent@demo.gov | Adoption and foster care: apply, then track | D |
| 9 | regulator@demo.gov | Adoption: move a case on; Referrals: place a night care referral; Child protection | D, E, F |
| 10 | admin@demo.gov | Security and audit: audit log (your sign-ins are there), controls, data map | H |

To start over, run `npm run db:reset` (or `npm run db:seed`, which is safe to re-run).

## Related research

- [Adoption in Guyana](research/adoption-guyana.md): the CPA adoption form, reported process and open questions.
