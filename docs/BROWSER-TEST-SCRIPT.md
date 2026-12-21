# Browser test script: CPA Childcare Portal (for Claude in Chrome)

Paste everything below the line into Claude in Chrome. Run `npm run db:reset` first so the records named here exist. If `npm run dev` started on a port other than 4000, change the two URLs below.

---

You are testing a demo web portal running at http://localhost:4000 in this browser. A person is watching you to learn how it works and how it looks. Work slowly and visibly.

## How to work

- Open a new tab for http://localhost:4000 (if the person gives another port, such as 4002, use that instead). Do not use any other tab.
- Each step: go to the page, take a screenshot, do the actions, take a screenshot of the result. Scroll each new page top to bottom once so the viewer sees the whole design.
- Labels in «» are the exact text on screen. If a label is not found, use the closest match, note it, and carry on.
- Never press a «Print» button (it opens a browser dialog that blocks you). Never open a link to another website.
- All data is fictional. Type the sample values given. Use any short text where a step says "any text".
- File inputs: if you cannot attach a file, note "upload skipped" and continue with the next step that does not need it.
- If a step fails twice, record it as FAIL with what you saw and move on. Do not loop.
- Record a GIF named `cpa-portal-test.gif` if you can.

## Switching accounts

Every password is `demo1234`.

| Short name | How to sign in |
|---|---|
| Provider | /login → under «Try the demonstration» press «Provider» (Michelle Doodnauth: no applications yet) |
| Provider with centres | /login → type centres@demo.gov and demo1234 in the sign-in form (Savitri Ramdeen: owns Sunrise, Discovery Kids, Kaieteur Kids, Ramdeen Home Care). Not in the demo picker. |
| Officer | /login → «CPA officer» |
| Inspector | /login → «Inspector» |
| Parent | /login → «Parent» (Candace Lewis: no cases yet) |
| Ravi | /login → type `ravi.singh@example.com` and `demo1234` → «Sign in» (parent with a subsidy award due for renewal) |
| Admin | /login → «Administrator» |
| Kezia | /login → type `kezia.persaud@example.com` and `demo1234` → «Sign in» |

To switch: open the name at the top right of the portal and press «Sign out», then sign in again.

## Report at the end

One table: step number, PASS / FAIL / PARTIAL, one-line note. Then a short list of UI observations (layout, contrast, anything broken or confusing). Keep it under 60 lines.

---

## Part A. Public site (signed out)

A1. Open `/`. Wait 12 seconds and watch the photo slideshow change. Hover the photo: it should stop. Press «Next photograph».
A2. Scroll the landing page. Note the sections «How can we help you?», «Browse by region», the sign-in cards, «From the Ministry», «How a centre gets its licence». Click one round "i" button, then press Escape.
A3. In the hero search type `Georgetown`, press «Find a day care». Expect the directory page.
A4. Go back to `/`. Under «Browse by region» press the tile for Region 4. Expect `/search` with Region 4 selected.
A5. On `/search` set «Type of care» to «Night care», press «Search». Expect only Moonlight Night Care Centre. Press «Clear filters».
A6. Search `Nowhere123`. Expect «No licensed centres found». Press «Show all centres».
A7. Open Sunrise Day Care Centre with «View centre». Expect the licence card, «Latest assessment», contact details, «Report a concern». Press «Report a concern», read it, press «Back to centre».
A8. Open `/adoption`. Press «Register your interest» on «Become a foster parent». Expect a «Parent sign in» page. Do not sign in yet.
A9. Open `/help`. Expand two questions.
A10. Open `/login`. Type `parent@demo.gov` and `wrongpass`, press «Sign in». Expect «That email or password is not right…». Press «Show» on the password field.
A11. Open `/register`. Choose «Parent», name `Test Parent`, email `test.parent1@example.com`, password `abc`. Press «Create account». Expect «Use at least 8 characters.» Change the password to `demo12345`, press «Create account». Expect the parent home. Sign out.
A12. Resize the window to about 400 px wide (or note that you cannot). Open `/`, press «Menu», then close it. Restore the size.

## Part B. Provider: dashboard and new application (Provider)

B1. Sign in as Provider. Expect «Welcome, Michelle» and «No applications yet» (no tiles, no applications).
B2. Press «Apply for a licence».
- Type: «Day care centre», «Continue».
- Centre: name `Little Stars Day Care`, «Region» Region 4, town `Georgetown`, address `12 Sample Street`, «Continue».
- Children: press «Continue» once with the number empty and note the error. Enter `25`, choose «2–3 years», «Continue».
- Operator: «Individual», phone `6001234`, «Continue».
- Documents: add files to all 11 if you can. Note that «Submit application» stays disabled until all are added.
- If uploads worked: «Continue», then «Submit application». Expect «Submitted». If not: press «Save draft».
B3. Back on the dashboard, note your new application. Sign in as Provider with centres. Expect «Welcome, Savitri», three tiles and the sections «In progress» and «Licences and decisions». Open Sunrise Day Care Centre. Note the tracker, the licence card and the «Paid» fee.

## Part C. Licensing a centre end to end

C1. Sign in as Officer. Note «Welcome, Roxanne», the five tiles and the «Work queue».
C2. Press «Applications». Click the status chips «New», «Assessment», «Provisional», «All».
C3. Open Rainbow Steps Day Care Centre. Press «Start review», confirm. On one document press «Accept». On another press «Return», reason `Copy is not readable`, confirm.
C4. Press «Send for Fire and health checks». Expect a warning that documents are not yet accepted; confirm.
C5. Press «Record check result»: «Guyana Fire Service», «Passed», «Save result». Press it again: only «Public health» is offered. Choose «Failed», leave the note empty and note that «Save result» stays blocked with a message; add the note `No hot water in the kitchen`, «Save result». Expect «Record check result» to be greyed out now that every check has a result. On the public health row press «Change result»: «Passed», «Reason for the change» `Re-inspected: hot water fixed`, «Save change». Expect «Changed by Roxanne Bacchus» with today's date on that row.
C6. Expect «All checks passed». Press «Register centre», confirm.
C7. Press «Schedule assessment», «Inspector» Trevor Alleyne, «Schedule».
C8. Open Kaieteur Kids Day Care Centre. Press «Request documents», «What is needed» `Updated fire certificate`, «Send request».
C9. Sign in as Inspector. Open the «Schedule» and «Completed» pages briefly, then «My assessments». Open Bright Path Day Care Centre: expect 5 of 7 areas marked (one «Satisfactory with notes»), one area with a finding only and one not checked; go back. Open Rainbow Steps under «To do».
C10. Under «Premises and safety» press «Add finding», «Needs correction», text `Exit door latch sticks`, «Save finding». Note the outcome suggestion. Add a «Serious» finding with any text and note that the suggestion changes. Press «Remove» on the serious finding, confirm.
C11. Under «Premises and safety» press «Mark satisfactory», note `Latch fixed during the visit`, confirm: the area shows «Satisfactory with notes». Press «Mark satisfactory» on every other area except the last. Press «Record outcome»: «Passed» is not offered and a line says 1 area is not yet marked satisfactory; press «Cancel». Mark the last area, press «Record outcome», choose «Passed», «Save outcome». Expect the area buttons to disappear (read-only).
C12. Sign in as Officer. Open Rainbow Steps: expect «Fee: Due» and «Issue licence» blocked, naming the returned document and the unpaid fee. Then open Palm Court Day Care Centre (documents accepted, fee paid), press «Issue licence», confirm. Note the licence number.
C13. Open Discovery Kids Centre: expect «Fee: Due» and «Issue provisional licence» blocked until the fee is paid.
C14. Open Little Explorers Day Care Centre, press «Schedule re-assessment», Trevor Alleyne, «Schedule».
C15. Sign in as Inspector, open Little Explorers, press «Mark satisfactory» on every area, then «Record outcome» «Passed», «Save outcome».
C16. Sign in as Officer, open Little Explorers, press «Upgrade to full licence», confirm. Note that the licence number is unchanged.
C17. Sign in as Provider with centres. Open Kaieteur Kids: note the banner asking for documents. Upload a file on the requested row if you can, then press «Resubmit».
C18. Still as Provider with centres, open Discovery Kids Centre. Press «Pay licence fee», then «Mark as paid (demo)». Expect «Paid on» today's date. Sign in as Officer, open Discovery Kids Centre, press «Issue provisional licence», confirm.
C19. Sign out. Open `/search`, filter Region 4. Expect Palm Court listed as Licensed and Discovery Kids as Provisional.

## Part D. Refusal and revocation (Officer)

D1. Sign in as Officer. Open Little Stars Day Care (from B2) if it was submitted, otherwise Sea Breeze Home Care. Press «Start review» if shown, then «Refuse». Note «This cannot be undone.». Reason `Premises not suitable`, «Refuse application».
D2. Open Rainbow Steps. Press «Revoke licence», reason `Demo revocation`, «Revoke licence».
D3. Open «Centres» from the menu (there is no «Licences» item; `/regulator/licenses` opens Centres). Click each filter: «Licensed», «Provisional», «Expiring», «Fee unpaid», «Suspended or closed», «No licence», «All». Then open «Assessments» and «Reports». Scroll each.
D4. Sign out. Check `/search`: Rainbow Steps should no longer be listed.

## Part E. Childcare subsidy

E1. Sign in as Parent. Note «Welcome, Candace», the «Childcare subsidy» card and no «Your subsidy» section (no cases yet).
E2. Sign in as Ravi. Open «Subsidy». Open the case marked «Renewal due». Press «Award letter», scroll it (do not press «Print»), go back. Sign in as Parent again.
E3. Press «Apply for the childcare subsidy».
- About you: phone `123`, press «Continue», note the error. Phone `6005555`, employer `Sample Employer Ltd`, job `Clerk`, hours `40`, «Continue».
- Children: first `Amara`, last `Lewis`, a date of birth 7 years ago, «Continue», note «Child must be under 6». Change it to 10 March 2023, «Continue».
- Centre: Region 4, choose Sunrise Day Care Centre, «Continue».
- Proof: add the three files if you can, «Continue». Review: note «If approved». «Submit».
E4. Sign in as Officer, open «Childcare subsidy». Click the four tiles.
E5. Open Alicia Thomas. Note «Eligibility» 7/8 and «Some checks are not met».
E6. Open Candace Lewis's new case (status Submitted). Press «Approve». Note the award.
E7. Open Ravi Singh. Press «Decline», reason `No proof of work`, «Confirm decline».
E8. Sign in as Parent, open «Subsidy», confirm the new case is «Approved».

## Part F. Adoption and foster care

F1. Signed in as Parent, on the home page press «Apply to adopt or foster» (or open `/adoption/apply?type=adoption`).
- Type: «Adoption», Region 4, «Married», «Continue». On the next step press «Continue» with the fields empty and note the errors.
- Fill the required fields with made-up names and dates through «Applicants», «References» and «Children». «Birth parents»: skip.
- «Medicals»: add files if you can, doctor `Dr Sample`, any date.
- «Declaration»: tick both boxes, «Submit application». Note the reference.
F2. Press «Track my application». Note your case (the only one: the demo parent starts with none).
F3. Sign in as Officer, open «Adoption». Click the stage chips.
F4. Open CPA-AD-2026-0004. «Start screening», confirm. «Move to home study», confirm. «Record home study»: any date, «Recommend», summary `Suitable home`, «Save». «Send to Board», confirm.
F5. Open CPA-AD-2026-0002. «Record Board decision»: «Defer», empty reason, «Save decision», note the error. Reason `More references needed`, save. Press «Return to Board», confirm. «Record Board decision»: «Approve», «Save decision». «Refer to court», confirm. «Record court order»: court `High Court`, number `HC-0001`, any date, «Save order». «Close case», reason `Order granted`.
F6. On any open case: change «Case category», «Save category». Add a note. Click the tabs «Summary», «People», «Documents», «Decisions», «History».
F7. Open the case you created in F1. «Start screening», then «Not approved», reason `Incomplete references`.
F8. Signed in as Parent, open `/adoption/apply`. «Foster care», Region 3, «Married», «Continue», fill the required fields as in F1 and «Submit application». Note the CPA-FC reference. Sign in as Kezia, open «Adoption», open that foster case. «Start screening», confirm. «Move to home study», confirm. «Record home study», save. «Approve», confirm. «Register as carer», confirm.
F9. Sign in as Parent, open «Adoption and foster care», then «My applications». Expect the foster case at «Approved carer» and your F1 case «Not approved».

## Part G. Referrals and child protection (Officer)

G1. Sign in as Officer, open «Referrals». Click the «Open», «Placed» and «Closed» tiles.
G2. Press «New referral», then «Open referral» with everything empty: note the errors. Fill: `Test`, `Child`, a date of birth 3 years ago, «Care needed» Day care, «Reason» Parent works or studies, «Open referral».
G3. On the new referral, note the centres offered under «Choose a centre». Select Sunrise, «Place child», «Confirm».
G4. Press «Close referral», reason `Family moved`, confirm.
G5. Open CPA-RF-2026-0002 (Night care). Note that only Moonlight is offered. Do not place it.
G6. Open «Child protection». Note the view-only banner. Click two status chips and open one case.

## Part H. Region and role security

H1. Sign in as Admin. Open «Referrals», open Omari Grant (Region 6). Copy the page URL into your notes.
H2. Sign in as Officer. Open that URL. Expect a "could not be found" page.
H3. As Officer, open `/admin`. Expect to land back on the officer dashboard.
H4. Sign in as Parent, open `/regulator`. Expect the parent home.
H5. Sign out. Open `/login?next=//example.com`, sign in as Parent. Expect to stay on localhost (parent home).

## Part I. Administration and audit (Kezia and Admin)

I1. Sign in as Kezia. Open «Compliance» (enforcement), open CPA-EN-2026-0021. Open «Police clearances», open the «Not cleared» record.
I2. Sign in as Admin. Press «Settings». Open «Licence fees», «Licensing rules», «Minimum Standards», «Regions».
I3. Open «Security and audit». Open each control area except the «Audit log» and «Incidents» rows (known link bug). Open «Data map», «Action plan», «Incidents», «Suppliers», «Access reviews», «Change control».
I4. Open «Audit log». Expect «Chain verified». Find today's «Signed in», «Sign-in failed», «Viewed» and «Decision» entries.
I5. Switch the colour theme to dark in the account menu, view two pages, switch back.

Write the report.
