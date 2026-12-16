# Aegis MVP: how the application works

A guide to the codebase and its workflows. It is written from reading the source, so where the
code and the README disagree, this follows the code.

---

## 1. What it is

Aegis is a demo platform for a **state child care regulator**. It covers the agency's whole job in one
web app: licensing new child care providers, inspecting them, running background checks,
enforcement, family childcare subsidies (CAPS), Pre-K and quality ratings, NIEER quality
benchmarks, federal reporting, and a security and compliance console.

One codebase serves six audiences, each with its own section of the site:

| Audience | URL area | Who they are |
|---|---|---|
| Public | `/`, `/search`, `/public/state-quality` | Anyone looking up a licensed provider |
| Applicant | `/applicant` | A child care provider applying for a license |
| Regulator | `/regulator` | State licensing staff |
| Inspector | `/inspector` | Field inspectors |
| Parent | `/parent` | Families applying for childcare subsidy |
| Admin | `/admin` | State configuration and the compliance and security console |

---

## 2. The stack in one picture

```
Browser
  │  pages: React server components (render data on the server)
  │  forms: small client components that call the REST API with fetch()
  ▼
Next.js 14 App Router  ──────────────────────────────────────────────
  src/app/<role>/...         pages, one folder per audience
  src/app/<role>/layout.tsx  the login and role gate for that area
  src/app/api/...            REST endpoints (route.ts) that change data
  src/lib/...                business logic shared by pages and API
  ▼
Prisma ORM  →  PostgreSQL   (51 models in prisma/schema.prisma)
```

- **Reads:** pages query the database directly through Prisma on the server. There is no API
  call for reads.
- **Writes:** writes go through the 26 route handlers in `src/app/api/` (plus 3 auth routes). Only
  12 client components in the whole app send data. Everything else is display.
- **Auth:** a signed cookie (`aegis_session`, an HS256 JWT holding userId, name and role), created
  at login and checked on every request. See [section 6](#6-security-and-how-the-gates-work).
- **Audit:** every meaningful write also writes an `AuditLog` row. These rows are hash-chained:
  each row stores the hash of the previous one, so tampering can be detected
  (`src/lib/compliance/audit.ts`).

---

## 3. Codebase map

```
prisma/
  schema.prisma        data model (51 models, all statuses are plain strings)
  seed.ts              demo data: 5 users, facilities, applications at every stage, etc.
src/lib/               the business rules live here
  session.ts           create, read and destroy the session cookie; requireRole() (unused)
  auth.ts              bcrypt password check, login, register
  statuses.ts          application status machine (ALLOWED_TRANSITIONS) + labels and colours
  documents.ts         required document list per license type (CCLC vs FCCLH)
  format.ts            dates, money, license fee table, license number generator
  reference.ts         subsidy maths: state median income %, family fee, weekly rates
  nieer.ts             NIEER engine: 10 benchmark evaluators, class/site/state scoring, funding map
  nieer-server.ts      loads data from the DB and runs the NIEER engine
  compliance/          audit (hash chain), data classification, control catalog,
                       encryption (placeholder), PCI tokenization, PII masking
src/components/        AppShell (nav), StatusBadge, ProgressTrack, Timeline,
                       DocumentChecklist, NieerScorecard
src/app/api/           write endpoints, grouped by area:
  auth/                login, logout, register
  applications/        create, submit, documents, transition, inspect, issue, pay
  documents/           read, review
  inspections/         record outcome, add or resolve findings
  caps/                create subsidy application, add children, decide
  nieer/               assess, staff, credentials, PD records, coaching,
                       observations, screenings, export
```

Two license types appear throughout:
- **CCLC:** Child Care Learning Center.
- **FCCLH:** Family Child Care Learning Home.

---

## 4. The data model, grouped

| Group | Models | Purpose |
|---|---|---|
| Tenancy & config | `Tenant`, `StateConfig` | One record per state; fee and ratio settings |
| People | `User` | Login accounts with a `role` (APPLICANT, REGULATOR, INSPECTOR, PARENT, ADMIN) |
| Licensing core | `Facility`, `Application`, `ApplicationEvent`, `Document`, `Inspection`, `InspectionFinding`, `License` | The main pipeline |
| Background checks | `BackgroundCheck`, `BackgroundCheckEvent` | Fingerprint-based checks on staff |
| Enforcement | `AdverseAction`, `AdverseActionFinding` | Sanctions against providers |
| Family subsidy (CAPS) | `CapsApplication`, `CapsChild`, `CapsScholarship`, `CapsAttendance`, `CapsPayment` | Subsidy intake → scholarship → attendance → provider payment |
| Pre-K & quality | `PreKSite`, `PreKClass`, `QualityPortfolio`, `ReportSnapshot` | Pre-K program and Quality Rated stars (0–3) |
| NIEER evidence | `Staff`, `Credential`, `PdRecord`, `PdPlan`, `CoachingSession`, `Curriculum`, `CurriculumAdoption`, `LearningStandard`, `ClassAssignment`, `RatioSnapshot`, `ChildScreening`, `ClassroomObservation`, `ImprovementPlan`, `NieerBenchmark`, `NieerAssessment` | The evidence the NIEER engine scores |
| Compliance & security | `AuditLog`, `DataClassification`, `RetentionPolicy`, `ComplianceControl`, `Poam`, `SecurityIncident`, `VendorAssessment`, `AccessReview`, `ConsentRecord`, `DataSubjectRequest`, `EncryptionKey`, `ChangeRequest`, `PaymentToken` | Audit-readiness: NIST, SOC 2, PCI, privacy |

Every application change appends an `ApplicationEvent` (from, to, actor, note). That is what the
Timeline component shows on application pages.

---

## 5. Workflows

### Workflow A: getting a child care license (the core flow)

This is the centrepiece and the most complete flow in the app.

```
 APPLICANT                    REGULATOR                         INSPECTOR
 ─────────                    ─────────                         ─────────
 1. Apply wizard
    POST /api/applications
          │
        DRAFT
 2. Upload docs
    POST .../documents
 3. Submit
    POST .../submit
          │
      SUBMITTED ─────────► 4. "Start review"
                              POST .../transition {UNDER_REVIEW, claimAsReviewer}
                                  │
                             UNDER_REVIEW
                       5. Review each document
                          POST /api/documents/[id]/review (ACCEPTED/REJECTED)
                       6. Decide ───────────────┬──────────────┐
                          POST .../transition   │              │
                              │          DOCS_REQUESTED      DENIED (end)
                              │          (applicant re-uploads,
                              │           back to UNDER_REVIEW)
                           APPROVED
                       7. Schedule inspection
                          POST .../inspect {scheduledFor}
                              │
                     INSPECTION_SCHEDULED ─────────────────► 8. Visit; add findings
                                                                POST /api/inspections/[id]/findings
                                                             9. Record outcome
                                                                POST /api/inspections/[id]
                                                                {PASSED | PASSED_WITH_DEFICIENCIES | FAILED}
                                                                  │
                              ┌───────────────────────────────────┴─────────┐
                     INSPECTION_COMPLETE                            PLAN_OF_CORRECTION
                              │                          (provider fixes; regulator can
                              │                           re-schedule an inspection)
                      10. Issue license
                          POST .../issue
                              │
                       LICENSE_ISSUED
                       • creates or activates a Facility
                       • creates a License (e.g. CCLC-123456, valid 1 year)
                       • sets the fee from the capacity table
 11. Pay fee
     POST .../pay  ◄──────────┘
          │
 Facility now listed in public /search
```

**Rules in the code**
- **Allowed moves:** listed in `ALLOWED_TRANSITIONS` (`src/lib/statuses.ts`). The `/transition`
  endpoint rejects any move not in that table.
- **Required documents:** depend on license type (`src/lib/documents.ts`): identity affidavit,
  proof of ownership or lease, LOM orientation certificate, training, background, fire and health
  approvals, and so on.
- **Fee:** an FCCLH pays $50. A CCLC pays $50 up to 25 children, $100 up to 50, $150 up to 100,
  $200 up to 200, and $250 above that (`calcLicenseFee` in `format.ts`).
- **License number:** the type prefix plus 6 random digits. It is not checked for uniqueness.

**Gaps worth knowing**
- **Failed inspections:** a FAILED inspection moves the application to `INSPECTION_COMPLETE`, the
  same as PASSED, so a license can still be issued after a failed inspection.
- **Licenses without records:** `/transition` allows `INSPECTION_COMPLETE → LICENSE_ISSUED`
  directly. Used that way, the status says "issued" but no `License` or `Facility` record is
  created. Only `/issue` creates them.
- **Payment:** "Pay fee" is a demo button; no payment processor is connected.
- **File uploads:** only filenames are stored, not the files themselves.

**Try it:** log in as applicant, then regulator, then inspector, then regulator again, then
applicant, with password `demo1234` for each. The SUBMITTED demo application is "Sunshine Family
Home".

---

### Workflow B: family childcare subsidy (CAPS)

```
 PARENT                                   REGULATOR / ADMIN
 ──────                                   ─────────────────
 1. Apply wizard  (/parent/caps/apply)
    household size, monthly income, work/school activity,
    hours, county, citizenship + immunization checks,
    children (name, DOB, age group)
    POST /api/caps/applications
      → server computes % of State Median Income (SMI)
      → status DRAFT / SUBMITTED
 2. Add more children later
    POST .../children
                                          3. Review case (/regulator/caps/[id])
                                             POST .../decide
                                             {UNDER_REVIEW | DOCS_REQUESTED | APPROVED | DENIED}
                                               │
                                          APPROVED:
                                           • certified for 1 year
                                           • one CapsScholarship per child, auto-created
                                             with a weekly rate by age group, license type
                                             and a Quality Rated uplift
                                             (+12% / +25% / +42% for 1 / 2 / 3 stars)
 4. See scholarships on /parent/caps/[id]
    (attendance and provider payments exist as seeded data)
```

The subsidy maths is in `src/lib/reference.ts`: the SMI table, SMI percent, family fee and weekly
rates. These figures are labelled illustrative.

**Gaps**
- **Provider assignment:** on approval, scholarships go to the first facility that accepts CAPS,
  not to the provider the family chose.
- **No transition rules:** `/decide` does not validate moves, so any decision can follow any other.

---

### Workflow C: NIEER Pre-K quality readiness

NIEER publishes 10 Pre-K quality benchmarks every year: teacher degrees, specialised training,
class size, staff-to-child ratios, screenings, curriculum support, continuous improvement, and
others. Aegis scores a state, a site or a single classroom against them.

```
 Evidence recorded (seeded, or added through /api/nieer/*):
   Staff → Credentials, PD records, PD plans, Coaching sessions
   Classes → Class assignments, Ratio snapshots, Curriculum adoptions,
             Child screenings, Classroom observations → Improvement plans
          │
          ▼
 NIEER engine  (src/lib/nieer.ts — pure functions evalB1 … evalB10)
   each benchmark → MET | PARTIAL | NOT_MET | INSUFFICIENT_DATA
                    + the evidence records that justify the verdict
          │
          ├─ scoreClass   → /regulator/nieer/class/[id]
          ├─ scoreSite    → /regulator/nieer/site/[id], applicant's /applicant/nieer
          └─ scoreState   → /regulator/nieer (Yearbook projection), /public/state-quality
          │
          ▼
 fundingMap()  → /regulator/nieer/funding: which funding programs the score qualifies for
 POST /api/nieer/assess {persist}  → saves a NieerAssessment snapshot
 POST /api/nieer/export            → export (audited)
```

The seed data shows three sites scoring 10/10 (Magnolia), 8/10 (Bright Horizons) and 6/10
(Hillside). Every verdict points to the evidence records that justify it.

---

### Workflow D: inspections from the inspector's side

```
 /inspector            My queue: assigned inspections
 /inspector/schedule   upcoming visits
 /inspector/inspections/[id]
    ├─ Add finding     POST /api/inspections/[id]/findings   (rule, severity, note)
    ├─ Resolve finding PATCH-like POST .../findings/[findingId]
    └─ Record outcome  POST /api/inspections/[id]  → drives the application status (Workflow A, step 9)
 /inspector/history    completed visits
```

Inspectors can only change inspections assigned to them. That check exists in the findings routes.

---

### Workflow E: display-only modules (seeded data, no write endpoints)

These screens show realistic seeded data, but there is no API for changing it. They demonstrate
what the platform would cover.

| Screen | What it shows |
|---|---|
| `/regulator/background-checks` | Staff check pipeline: application submitted → director approval → Livescan → biometrics → searches → determination (national or comprehensive) → satisfactory or unsatisfactory → appeal |
| `/regulator/enforcement` | Adverse actions against providers, with history level I–IV and findings |
| `/regulator/quality-rated` | Quality Rated portfolios (draft → submitted → observed → rated, 0–3 stars) |
| `/regulator/prek` | Pre-K sites and classes |
| `/regulator/licenses`, `/facilities`, `/inspections` | Registers and lists |
| `/regulator/reports`, `/reports/ccdbg` | Snapshot metrics and the federal CCDBG report |
| `/admin/fees`, `/ratios`, `/rules`, `/tenants` | State configuration: fee schedule, ratio table, indicator library, tenants |

---

### Workflow F: compliance and security console (`/admin/compliance`)

A dashboard for audit-readiness, built from `src/lib/compliance/*` and seeded records:

| Page | Backed by |
|---|---|
| Overview + `framework/[code]` | `ComplianceControl` catalog mapped to NIST 800-53, SOC 2, PCI DSS, etc. |
| Audit log | `AuditLog`: every login, failed login, decision and export, hash-chained; `verifyAuditChain()` checks integrity |
| Data map | `DataClassification`: which fields hold PII, PCI or public data |
| Keys | `EncryptionKey` inventory |
| Incidents | `SecurityIncident` lifecycle (detected → contained → … → closed) |
| POA&M | Plan of Action & Milestones for open control gaps |
| Vendors, Access reviews, Change requests | Vendor risk, periodic access recertification, change management |

**How much of this is real:** the audit log, its hash chain, PII masking and the PCI card-number
guard are real code. Encryption at rest is a placeholder: it base64-encodes values (a comment says
so), and the KMS integration is a TODO. Most console pages display seeded records.

---

## 6. Security and how the gates work

1. **Login:** `POST /api/auth/login` checks the password against a bcrypt hash and sets a signed
   7-day cookie. Logins and failed logins are both audited.
2. **Page gates:** each area's `layout.tsx` reads the session on the server. With no session you go
   to `/login`; with the wrong role you go to your own home. These gates are solid.
3. **API gates:** every route returns 401 without a valid session; forged cookies are rejected.

**Known holes, confirmed against the running app**
- **Deny-list role checks:** most write routes check "role is not APPLICANT" instead of "role is
  REGULATOR or ADMIN". A **PARENT** account, which anyone can self-register, passes the role check
  on `applications/[id]/issue`, `transition` and `inspect`, and on `documents/[id]/review`.
  `requireRole()` in `session.ts` would fix this but is never called.
- **Inspectors:** they can issue licenses and change application status.
- **Session secret:** `SESSION_SECRET` falls back to a hard-coded string if unset.
- **Logout:** it only deletes the cookie; the token stays valid for 7 days. The cookie has no
  `secure` flag.
- **README admits:** no rate limiting, no lockout, no MFA.

---

## 7. A tour that covers every workflow

Password for all accounts: `demo1234`. Log out between roles, or use a private window.

| # | Log in as | Do this | Workflow |
|---|---|---|---|
| 1 | (none) | `/search`: open Bright Horizons Learning Center | Public |
| 2 | applicant@demo.gov | Dashboard: see 4 applications in 4 states; start **New application** and save a draft | A |
| 3 | regulator@demo.gov | **Pipeline**: open Sunshine Family Home, **Start review**, accept documents, **Approve**, **Schedule inspection**, **Record inspection outcome** (a regulator-scheduled inspection is assigned to the regulator), **Issue license** | A |
| 4 | inspector@demo.gov | **My queue**: open **Tiny Tots Academy** (seeded with the inspector), add a finding, record **Passed** | A, D |
| 5 | regulator@demo.gov | Open Tiny Tots Academy, click **Issue license** | A |
| 6 | applicant@demo.gov | Open the licensed application, click **Pay fee** | A |
| 7 | (none) | Refresh `/search`: the new facility is listed | A |
| 8 | parent@demo.gov | **Family subsidy**: start an application, add children | B |
| 9 | regulator@demo.gov | **Family subsidy (CFS)**: open the case, **Approve**, then view the scholarships | B |
| 10 | regulator@demo.gov | **NIEER Readiness**: state score, then drill into a site, then a class, then **Funding** | C |
| 11 | regulator@demo.gov | Background checks, Enforcement, Quality Rated, Pre-K, Reports → CCDBG | E |
| 12 | admin@demo.gov | **Compliance & Security**: audit log (your logins from steps 2–11 are there), data map, incidents | F |

To start over, run `npm run db:reset`. It wipes and reseeds the app's own Docker Postgres
database, `mhss-childcare-db`.

## Related research

- [Adoption in Guyana](research/adoption-guyana.md): official CPA adoption form, reported process, and open questions. Parked for Phase 6.
