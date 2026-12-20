# Plan: centre staff and Coursera training tracking (demo)

20 Dec 2026. Plan only; nothing is built yet. Answers `docs/HANDOFF-coursera-training-2026-12-20.md`,
whose sections 2.1–2.4 hold the Coursera API and Guyana research this plan relies on.

## 1. Decisions needed

The demo can be built now with the recommended defaults (✓). The real Coursera link waits for the
items marked ⏸.

| # | Question | Recommended answer | Needed for |
|---|---|---|---|
| D2 | Who is "staff"? | Employees of licensed centres only. CPA officers later. | ✓ demo |
| D3 | Is training mandatory for a licence? | No: visibility only, courses marked "to be confirmed by the CPA" | ✓ demo |
| D4 | Do staff get their own login? | No. The centre owner manages the roster; staff learn on Coursera | ✓ demo |
| D8 | Show "staff trained" in the public directory? | No | ✓ demo |
| D1 | Which Coursera org and programme do centre staff join? | A dedicated **CPA childcare workforce** programme inside the Government of Guyana Coursera org, with API credentials scoped to it | ⏸ real link |
| D5 | Pull only, or also xAPI push? | Pull only (`enrollmentReports`, nightly + "Sync now") | ⏸ real link |
| D6 | Consent wording and data-sharing agreement for sending names and emails to Coursera | Consent captured on every invite; send only name, email, opaque id | ⏸ real link (MHSSS legal) |
| D7 | API host and token URL | Settings in `.env`, not code | ⏸ real link (Coursera) |
| D9 | What id the MPS org uses | Ask MPS; matters only if CPA reads MPS data | ⏸ later |

## 2. How it works

**The portal is the record of who works where. Coursera is the record of what they learned.**

1. A centre owner adds staff to the roster: one at a time, or by uploading a CSV.
2. The owner confirms the staff member's consent and clicks **Invite**. The portal sends Coursera
   the name, email and an opaque id it generated (`cpa-<staffId>`), never an e-ID or national ID.
   Coursera emails the invitation.
3. The staff member learns on Coursera.
4. A sync (nightly, or the admin's **Sync now**) reads Coursera's progress report and matches each
   row on that opaque id, so email changes don't break the link.
5. People already trained under another Guyana cohort (MPS, WIIN, BIT) can't be matched by id. The
   owner adds the certificate's coursera.org/verify link and a CPA officer confirms it.
6. Officers see completion for the centres in their regions. The inspector sees a training summary
   beside the **Staffing** Minimum Standard, which already asks for "training on file"
   (`src/lib/standards.ts`).
7. When someone leaves, the owner marks them as left, and their programme membership is removed.

**Why the opaque id and not email or e-ID:** Guyana's existing programmes register people by email
(@gov.gy for MPS). Most centre staff are private-sector, so they have no @gov.gy address, and
emails change. There's no evidence of e-ID or SSO in any Guyana Coursera programme, and the e-ID
falls under the Digital Identity Card Act, so it never leaves the portal.

**For the demo**, a `mock` provider stands in for Coursera. Invites succeed instantly, and each
sync moves progress forward in a fixed, repeatable way. That lets the full story run without
credentials, and the same screens later work against the real API.

## 3. Lean scope (changes from the handover's proposal)

- **4 tables instead of 7.**
  - The training account fields go on `CentreStaff`, because each person has exactly one account.
  - The course and its requirement settings share one `TrainingCourse` table.
  - `XapiStatement` waits for D5.
- **No new officer centre page.** There's no centre detail page today (`src/app/regulator/facilities`
  is a list only), so officers get one **Workforce training** page: centres in their regions, then
  drill into one centre's staff.
- **xAPI push is out of the demo.** The `coursera-api` client is built only after D1, D6 and D7.
- **CSV roster upload is in.** "Centres upload staff" was asked for directly.

## 4. Data model

```prisma
model CentreStaff {
  id            String    @id @default(cuid())
  facilityId    String                       // → Facility (owner scope via facilityScope)
  fullName      String
  email         String?                      // invitation address only
  phone         String?
  position      String                       // DIRECTOR | CAREGIVER | ASSISTANT | COOK | OTHER
  startedAt     DateTime
  endedAt       DateTime?
  status        String    @default("ACTIVE") // ACTIVE | LEFT
  backgroundCheckId String?                  // optional link to a police clearance
  // training account (one per person)
  externalId    String    @unique            // "cpa-<id>", opaque, sent to Coursera
  trainingState String    @default("NOT_INVITED") // NOT_INVITED | INVITED | MEMBER | REMOVED
  invitedAt     DateTime?
  consentRecordId String?                    // → ConsentRecord, required before invite
  records       TrainingRecord[]
}

model TrainingCourse {
  id          String  @id @default(cuid())
  provider    String  @default("COURSERA")
  contentId   String  @unique                // normalised: "Course~abc" → "abc"
  contentType String                         // COURSE | SPECIALIZATION
  title       String
  approxHours Int?
  url         String?
  recommended Boolean @default(true)         // admin-editable; "to be confirmed by the CPA"
  positions   String?                        // comma list; empty = all positions
  dueWithinDays Int?                         // placeholder, admin-editable
}

model TrainingRecord {
  id              String    @id @default(cuid())
  staffId         String
  courseId        String
  overallProgress Int?                       // COURSE only; null for specializations
  isCompleted     Boolean   @default(false)
  completedAt     DateTime?
  lastActivityAt  DateTime?
  source          String                     // MOCK | CSV | API | MANUAL
  matchedBy       String                     // EXTERNAL_ID | EMAIL_CONFIRMED | MANUAL
  verifyUrl       String?                    // coursera.org/verify/... for MANUAL
  verifiedById    String?                    // officer who confirmed a MANUAL/EMAIL row
  updatedAt       DateTime  @updatedAt
  @@unique([staffId, courseId])
}

model TrainingSyncRun {
  id            String    @id @default(cuid())
  mode          String                       // MOCK | CSV | API
  startedAt     DateTime  @default(now())
  finishedAt    DateTime?
  rowsRead      Int       @default(0)
  rowsMatched   Int       @default(0)
  rowsUnmatched Int       @default(0)
  unmatched     Json?                        // rows awaiting admin resolution
  error         String?
}
```

The `Facility` table gains a `staff CentreStaff[]` field. `src/lib/scope.ts` gains
`staffScope(s) = { facility: facilityScope(s) }`. No existing data changes.

## 5. Screens

Following the design rules: no descriptor lines, ⓘ tips for explanations, equal card heights.

| Role | Where | What |
|---|---|---|
| Provider | New nav item **Staff and training** → `/applicant/staff` | Roster table (name, position, status, training state, progress bar), **Add staff**, **Upload CSV** (with template), **Invite** (consent checkbox), **Mark as left**, **Add certificate** (verify link) |
| Officer | New nav item **Workforce training** → `/regulator/training` | Region-scoped centres table: staff count, invited, % of recommended courses complete. Drill-in `/regulator/training/[facilityId]` lists staff (read-only). A **To verify** tab for manual certificates and email matches. **Export CSV** |
| Inspector | Existing assessment page `/inspector/assessments/[id]` | Read-only **Staff training** card: active staff, % complete, unverified certificates |
| Admin | New settings item **Training** → `/admin/training` | Connection (Demo / CSV / Coursera API) and last sync, **Sync now**, **Import Coursera report (CSV)**, unmatched rows (suggested email match → confirm), recommended course list (edit) |

## 6. Routes

Every route uses `requireRole`, zod and scope, and each write calls `audit()` with
`classification: "PII"`.

| Route | requireRole | Notes |
|---|---|---|
| `GET/POST /api/training/staff` | APPLICANT, REGULATOR, INSPECTOR, ADMIN (POST: APPLICANT, ADMIN) | `staffScope`; POST checks facility ownership |
| `PATCH /api/training/staff/[id]` | APPLICANT, ADMIN | Edit; `status: LEFT` calls `provider.remove()` |
| `POST /api/training/staff/import` | APPLICANT | CSV roster; per-row errors returned, nothing partial |
| `POST /api/training/staff/[id]/invite` | APPLICANT, ADMIN | Requires consent → creates `ConsentRecord`, calls `provider.invite()` |
| `POST /api/training/records` | APPLICANT | Manual certificate with verify URL; unverified until an officer confirms |
| `POST /api/training/records/[id]/verify` | REGULATOR, ADMIN | Region scope |
| `GET /api/training/export` | REGULATOR, ADMIN | CSV of the officer's scope; audited as EXPORT |
| `POST /api/admin/training/sync` | ADMIN | Runs `provider.fetchProgress()`, writes `TrainingSyncRun` |
| `POST /api/admin/training/import` | ADMIN | Coursera report CSV → same matcher as the sync |
| `POST /api/admin/training/unmatched/resolve` | ADMIN | Confirm an email match or dismiss the row |
| `PUT /api/admin/training/courses` | ADMIN | Recommended course list |

## 7. Code layout

- `src/lib/training/provider.ts`: the `TrainingProvider` interface (`invite`, `remove`,
  `fetchProgress`, `status`) and `getProvider()`, chosen by the `TRAINING_PROVIDER` setting
  (`mock` by default).
- `src/lib/training/mock.ts`: the deterministic demo provider.
- `src/lib/training/csv.ts`: parses Coursera's enrolment report export.
- `src/lib/training/match.ts`: one matcher for both. It normalises ids, matches on `externalId`,
  keeps email matches as *suggestions* (never auto-applied), never averages specializations with
  courses, and upserts on `(staffId, courseId)`.
- `src/lib/training/summary.ts`: completion figures per staff member, centre and region, used by
  all four screens.
- Later, after D1/D6/D7: `src/lib/training/coursera-api.ts`. It gets a client-credentials token,
  caches and refreshes it, pages through `enrollmentReports`, and calls invitations and
  memberships.
- `.env.example` gains these placeholders: `TRAINING_PROVIDER`, `COURSERA_API_BASE`,
  `COURSERA_TOKEN_URL`, `COURSERA_CLIENT_ID`, `COURSERA_CLIENT_SECRET`, `COURSERA_ORG_ID`,
  `COURSERA_PROGRAM_ID`.

## 8. Phases

| Phase | Work | Accept when |
|---|---|---|
| **P1 Data and seed** | Schema (section 4), `staffScope`, seed: about 25 staff across the demo centres (some invited, some mid-course, one finished, one left, one manual certificate awaiting verification), 5 sample courses marked "sample, to be confirmed by the CPA" | `db:push` and `db:seed` clean; seed re-runnable; tsc clean |
| **P2 Provider layer** | `provider.ts`, `mock.ts`, `csv.ts`, `match.ts`, `summary.ts` + unit tests | Tests below pass |
| **P3 Provider screens** | Staff and training page, add, CSV upload, invite with consent, mark left, add certificate; routes 1–5 | Owner sees only their centres; every write audited |
| **P4 Officer and inspector** | Workforce training page, drill-in, To verify, export; inspector card; routes 6–7 | Region 4 officer sees Region 4 only; other regions 404 |
| **P5 Admin** | Training settings page; routes 8–11 | Sync now changes progress; CSV import shows unmatched rows; email match needs confirming |
| **P6 Tests and smoke** | Extend `scripts/smoke.mjs`: add staff → invite → sync → officer sees it → other-region officer refused → parent refused | Smoke green; then `db:reset` |
| ⏸ **P7 Coursera API** | `coursera-api.ts`, token refresh, pagination, scheduled sync | Only after D1, D6, D7 |
| ⏸ **P8 xAPI receiver** | Idempotent on statement id | Only if D5 = push |

**Build order:** first P1 (one agent). Then P2 + P3 and P4 + P5 run as two parallel Opus agents
(they touch separate folders), then P6. P1–P6 are about 2–3 agent sessions.

**Unit tests (P2/P6):**
- mapping an `enrollmentReports` row to a record;
- normalising `Course~id` and bare ids;
- unmatched ids logged on the sync run;
- email matches held for confirmation;
- specializations kept out of the averages;
- pagination (with a mocked API in P7);
- token expiry and refresh (P7);
- region scope on every new route;
- an audit row on every write.

## 9. Demo walkthrough (about 3 minutes)

1. **Provider:** Staff and training → upload the sample CSV of 4 staff → invite one (consent
   ticked) → they show as Invited.
2. **Admin:** Training → Sync now → progress bars move; import a Coursera CSV → one unmatched row →
   confirm the suggested email match.
3. **Officer:** Workforce training → Region 4 centres with completion → drill into a centre →
   verify a manual certificate → Export CSV.
4. **Inspector:** open an assessment → the Staff training card sits next to the Staffing standard.

## 10. Risks

- **Coursera scoping (D1):** if CPA staff can only join the MPS platform, the API won't show
  private-sector caregivers. Hence the request for a dedicated CPA programme.
- **Data protection:** staff names and emails go to a US company. The opposition has already
  questioned the MPS arrangement. Keep consent records, send the minimum, and make it easy to
  remove someone.
- **Invented facts:** sample course titles, hours and due dates are placeholders labelled "to be
  confirmed by the CPA". Nothing claims training is a licence condition.
