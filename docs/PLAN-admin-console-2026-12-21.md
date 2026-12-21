# Plan: admin console for the IT-lead persona (Option A)

Written 21 Dec 2026. Supersedes section 4 of `PLAN-admin-settings-2026-12-18.md` and settles its four decisions.

## Decisions
1. Layout: **Option A**: grouped sidebar, overview as a work queue (chosen by the user).
2. Editable now: licence fees, licensing rules (ratios, group size, space, validity, provisional, fine), subsidy amount and period, staff region coverage. Minimum Standards stays read-only.
3. A change is direct, needs a reason, is audited with before and after, and is filed as a Live record in Change control. No second-admin approval.
4. Audit log gets filters, 50-row pages, row detail (before, after, reason, hashes) and a CSV export (admin only, itself audited).

Decisions 2–4 are the recommendations from the planning mockups; the user chose Option A without changing them.

## When a value changes
| Setting | Takes effect for | Existing records |
|---|---|---|
| Licence fee | Applications submitted after the change | The fee is now stored on an application at submission. On a fee change, submitted unpaid applications of that type with no stored fee get the old fee first. Paid fees and issued licences already keep theirs. |
| Validity, provisional maximum | Licences issued after the change | Issued licences keep their expiry. |
| Subsidy amount, period | Awards decided after the change | Decided awards already store amount and period. |
| Ratios, group size, space, fine | Shown on the public service page and the admin page | No stored records use them. |

## Phases (each: `npx tsc --noEmit`, `npm test`, then commit on local main)
1. **One source of truth.** `src/lib/settings-defs.ts` (client-safe list of settings: label, unit, bounds, zod) and `src/lib/settings.ts` (server: `getSettings()`). `services.ts` takes validity, provisional and ratios from the page. The issue dialog takes validity months as a prop. Delete unused `src/lib/reference.ts`. Unit tests for the definitions and a guard test that pages don't import `CONFIG_DEFAULTS` / `RATIO_DEFAULTS`.
2. **Editable configuration.** `PUT /api/admin/settings`: `requireRole(["ADMIN"])`, zod per setting, reason required (5–500 chars), optional "Confirmed by the CPA". National values (all regions), so no region scope applies. One transaction: fee snapshot (above), upsert, Change control record. Then `audit()` WRITE on `Setting` with before, after and reason, and `revalidatePath` for the pages that show values. The submit route stores the fee. Fees, Licensing rules and a new Subsidy page get an Edit dialog per row (`ConfirmAction`) and show the last change. Confirmed values lose the Illustrative badge (stored as `CONFIRMED` rows in StateConfig).
3. **Navigation and overview.** Grouped sidebar: Overview · People and access (Users and invites, Regions and coverage, Access reviews) · Configuration (Licence fees, Licensing rules, Subsidy, Minimum Standards) · Security and audit (Security overview, Audit log, Incidents, Action plan, Change control, Data map, Suppliers) · Integrations (Connections, Training (Coursera)) · Licensing console. Overview: four tiles, Needs attention, Recent changes, Integrations. Existing URLs stay. Security sub-pages lose the duplicate back link; breadcrumbs come from the nav, which fixes "Vendors". New `/admin/integrations` page: Coursera (live demo), MMG and PayOS (demo targets), MyGuyana e-ID (coming soon), email and SMS (not connected in the demo).
4. **Audit log.** Filters in the URL (who, action, record, outcome, from, to, search), 50 per page, row detail, `GET /api/admin/audit/export` (`requireRole(["ADMIN"])`, same filters, capped at 10,000 rows, audited as EXPORT).
5. **Regions and coverage.** A table per region (officers, inspectors, centres, open applications, a gap flag) and a coverage grid (staff × regions) that saves through the existing audited `PATCH /api/admin/users/[id]`.
6. **Data map wording.** Legal basis and retention shown as "to be confirmed by the CPA".

## Tests added
- Unit: setting definitions accept and reject the right values; guard test on default imports.
- Smoke: settings PUT as admin 200 with an audit row and a change record; as officer 403; signed out 401; bad value, unknown key and missing reason 400; fee snapshot on a submitted unpaid application; audit export as admin 200 CSV with an EXPORT audit row; as officer 403.
- e2e:ui: change a fee in the UI and see it on the service page, then put it back; audit filter and paging; coverage grid save; nav links reach every admin page.

## Verify before handing back
`npx tsc --noEmit`, `npm test`, `npm run build` + `next start -p 4000`, `npm run smoke`, `npm run e2e:ui`, `npm run db:reset`, `graphify update .`
