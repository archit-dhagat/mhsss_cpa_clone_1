# Plan: editable licensing settings and a usable admin section

> Superseded for the build by `PLAN-admin-console-2026-12-21.md`, which settles the decisions below.

Written 18 Dec 2026. Nothing in this plan is built yet. The staff invite page is being built separately.

## 1. What is true today

| Setting | Stored in | Admin can edit? | Where it shows | Live or fixed? |
|---|---|---|---|---|
| Licence fees (3 types) | `StateConfig` FEE | No (read-only list) | `/services`, the day care licence page, the provider's application, the officer's case page, payment | Live everywhere except the fee table on the service page (`src/lib/services.ts` falls back to the defaults if the page passes no values) |
| Subsidy amount per child and period | `StateConfig` SUBSIDY | No | subsidy service page, parent home, parent help, apply form, both subsidy case pages, award decision | Live |
| Licence validity (12 months), provisional maximum (3 months) | `StateConfig` LICENCE | No | licence issue (`src/lib/licensing.ts`) is live. **Fixed text:** `services.ts` lines 244, 247 and 268 use the defaults; `CaseActions.tsx:167` says "Valid for 12 months." | Mixed |
| Non-compliance fine | `StateConfig` PENALTY | No | admin page only | Live |
| Staff-to-child ratios and maximum group size | `StateConfig` RATIO (JSON) | No | admin page reads live values; the day care licence page (`services.ts:282`) uses `RATIO_DEFAULTS` | Mixed |
| Space per child (indoor, infant, outdoor) | `StateConfig` SPACE | No | admin page only | Live |
| Minimum Standards areas | Code: `STANDARD_AREAS` in `src/lib/standards.ts` | No | inspector assessment form, inspector help, admin page | Fixed in code |
| `src/lib/reference.ts` (35 sq ft, 1:8 …) | Code | n/a | Not imported anywhere | Dead data; it disagrees with the config, so delete it |

Already snapshotted, which is good: the fee is stored on the licence when it is issued (`License.feeAmount`), and a subsidy award stores its amount and period when it is decided. A later change does not alter those records.

## 2. Plan

### Phase 1: one source of truth (no UI change)
1. Add `getSettings()` in `src/lib/config.ts`. It returns every number setting in one query (fees, subsidy, licence, penalty, space, ratios), with defaults as the fallback.
2. Make `services.ts` take all its values from the page (ratios, validity, provisional), not from `CONFIG_DEFAULTS` or `RATIO_DEFAULTS`. Pass them from `/services` and `/services/[slug]`.
3. `CaseActions.tsx:167`: pass validity months in as a prop from the case page.
4. Delete `src/lib/reference.ts`.
5. Add a unit test that fails if any page file imports `CONFIG_DEFAULTS` or `RATIO_DEFAULTS` directly. Only `config.ts`, the seed and the admin pages may use them.

### Phase 2: the admin can edit
1. Add the API `PUT /api/admin/settings`, `requireRole(["ADMIN"])`. It takes `{domain, key, value}` with a zod schema per key:
   - fees: whole G$, 0 to 1,000,000
   - months: 1 to 60
   - ratio: "1:n" with n from 1 to 30, and group size 1 to 60
   - square feet: 1 to 200
2. Upsert on `(tenantId, domain, key)`.
3. Write `audit()` with the before and after values (classification INTERNAL, framework CHANGE).
4. Call `revalidatePath` for `/services`, `/services/[slug]` and the parent and provider pages that show the values. Most of these are already dynamic, but this keeps a production build correct.
5. Admin pages become forms: each row has an Edit button that opens a small dialog (the existing `ConfirmAction` pattern) with the new value and a required reason. The row shows "Last changed 18 Dec by MHSSS Admin".
6. Keep the "Illustrative" badge until the CPA confirms a value. The admin clears it with a "Confirmed by the CPA" tick, stored as `toConfirm` the way ratios already do it.

### Phase 3: Minimum Standards editable (bigger, optional)
- Move `STANDARD_AREAS` into a table (`StandardArea`: code, label, examples, sort order, active).
- Findings keep the area code, so old assessments still read correctly. Retire areas instead of deleting them.
- Do this only if the demo needs it.

### Verify
- `npx tsc --noEmit`, `npm test`.
- On a **production build** (`npm run build && npm start`): change the day care fee and the validity months as admin, then check `/services/day-care-licence`, the provider's application page, the officer's case page and the issue dialog all show the new values. Check that an already-issued licence keeps its old fee.
- Confirm a non-admin gets 403 from the API.

## 3. Decisions for you

1. **Existing records when a value changes.** Recommendation: new values apply only to new fees, licences and awards. Issued licences, paid fees and running subsidy awards keep what they had. Most of this is already true.
2. **A reason on every change?** Recommendation: yes, required and shown in the audit log, since an IT head will expect a change trail.
3. **Minimum Standards editable now (phase 3) or later?** Recommendation: later.
4. **Who approves a change?** Recommendation: none for the demo. Later, a change request reviewed by a second admin could use the existing Change control area.

## 4. Making the admin section usable

The demo persona is the IT head, who will spend time here. What is wrong now:
- **Everything is read-only.** Fees, rules and standards are lists with nothing to do on them.
- **The overview** shows four numbers and a list of links, with nothing that needs attention.
- **The audit log** loads every event on one page (about 20,000 pixels tall) with no filter, search or paging.
- **The Security and audit landing** shows seven stat tiles and a controls table, and it isn't clear what to act on.
- **Regions** repeats the same officer and inspector on eight of ten cards, so it reads as filler.
- **There is no user management** (being built now).

Proposed structure (sidebar groups):

| Group | Pages |
|---|---|
| Overview | Needs attention: pending invites, disabled accounts, open incidents, overdue actions, values still marked Illustrative. Recent changes: the last 10 settings, role and user changes from the audit log |
| People | Users and invites (new), Regions and staff coverage (assign officers and inspectors to regions from here) |
| Licensing settings | Fees, Rules (ratios, space, validity, fine), Subsidy, Minimum Standards. All editable as in Phase 2 |
| Security and audit | Audit log with filters (who, action, date range, outcome), paging of 50 and a CSV export; then Incidents, Actions, Access reviews, Changes, Suppliers, Data map |
| Licensing console | Link out to `/regulator` (unchanged) |

Order of work:
1. Overview "Needs attention" and the audit log filters and paging. These have the biggest visible effect for the demo.
2. Phase 1 and 2 settings editing.
3. Regions as a staff coverage editor (it reuses the user-management API).
4. Phase 3 if wanted.
