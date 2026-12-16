# Adoption in Guyana: research for Phase 6

Status: **built as a demo in Phase 6** (see section 4). Researched 16 Dec 2026.

Each fact is marked:
- **[Form]** read directly from the official MHSSS / CPA form
- **[Reported]** from secondary sources (news, guides); verify before building
- **[To confirm]** with CPA

## 1. Primary source: the official application form (2025)

Source: MHSSS, "Revised Application form" (PDF, created 3 Oct 2025, author "CPA #4"):
https://mhsss.gov.gy/wp-content/uploads/2025/10/Revised-Application-form.pdf

The form is headed **Childcare & Protection Agency, First Schedule**. It has two forms.

### Form A: Application for Adoption [Form]

**Part 1, particulars of applicant(s).** One or two applicants.
- Marital status: Single / Married / Separated / Divorced / Widowed / Common-law
- For each applicant:
  - first name, surname, sex, date of birth (DD/MM/YY), occupation
  - address and country (a second address if different)
  - telephone, email
  - country of birth, nationality/citizenship, ethnic origin, religion
  - relationship to the child/ren
- Two references, not related to the applicants:
  - name, profession, address
  - local and overseas contact, email

**Part 2, particulars of child/children.** Up to 4 children per application, "as per the child's birth certificate".
- For each child: first name, surname, gender, date of birth, age
- Country of birth if not Guyana
- Current caregiver, and their relationship to the applicant
- Current address
- Reason for adoption

**Part 3, birth parents.** Mother and father, each with:
- first, middle and surname
- date of birth, country of birth if not Guyana
- relationship to the applicant
- last known address
- if deceased: date and cause of death

**Declaration**, signed by the applicant(s) and dated:
- (a) no payment or reward made or attempted for the adoption, and not coerced: the application is of their free will
- (b) the information is true

**For official use:** Case category. Checkboxes: *International: overseas-based Guyanese* / *non-Guyanese*.

### Form B: Medical certificate [Form]

Titled "Adoption of Children Act No. 18 of 2009". Completed by a qualified medical practitioner.

**Part I, applicant** (a second copy for the spouse in a joint application):
- health problems affecting the ability to meet the child's physical and emotional needs
- infectious disease the child could contract
- neurotic or allied illness
- epilepsy
- general health and fitness to perform the duties of a parent
- signed with qualification, hospital/practice, address and date

**Part II, child:**
- nutritional standard (good / fair / poor)
- syphilis or venereal disease, with lab tests and results
- tuberculosis
- epilepsy
- skin and eye infections
- ears and hearing, nose and throat
- heart or lung disease
- bowel and bladder control for age
- infectious or contagious disease
- history of malaria, typhoid, measles, chicken-pox, whooping cough, diphtheria or mumps
- vaccination
- mental and physical development for age
- rickets
- behaviour, speech and articulation
- prognosis if neglected or underfed
- any other condition the adopter should know
- signed with qualification, practice, address, telephone and date

## 2. Legal and institutional framework [Reported]

- **Law:** the Adoption of Children Act, **No. 18 of 2009**. The Act number is confirmed by Form B; its full text was not readable from parliament.gov.gy (403).
- **Bodies:**
  - Childcare and Protection Agency (CPA) under MHSSS
  - an **Adoption Board**
  - the **High Court**, which makes the adoption order
  - for intercountry cases, the CPA acts as the **Central Authority**
- **Stages for a local adoption,** pieced together from news reports; to be confirmed:
  1. Application to CPA: Form A plus Form B medicals.
  2. CPA investigation and assessment: social investigation and home study of the applicants and the child.
  3. The Adoption Board reviews and decides: approve, defer or reject.
  4. The court considers the case. The Agency gives its view on the child's best interests, and a judge makes the adoption order.
  5. The order is registered (Adopted Children Register) and documents are issued. [To confirm]
- **Eligibility:** a 2024 framework reportedly allows applicants **aged 18 to 65**. [Reported, to confirm]
- **Intercountry:**
  - The Hague Adoption Convention reportedly entered into force for Guyana on **1 June 2019**.
  - Intercountry adoptions reportedly resumed in late 2024 with the launch of the Guyana Central Authority.
  - The U.S. requires an "Article 5 letter" before finalisation in non-transition cases.
  - Sources conflict on dates and status. [To confirm]

Sources:
- https://travel.state.gov/content/adoptionsabroad/en/country-information/learn-about-a-country/guyana.html (403 to automated fetch)
- https://www.parliament.gov.gy/documents/acts/2951-act_18_of_2009.pdf (403 to automated fetch)
- https://guyanachronicle.com/?p=638486
- https://kaieteurnewsonline.com/2020/11/16/newly-installed-adoption-board-begins-processing-cases-left-for-years/
- https://guyanatimesgy.com/adoption-board-makes-changes-bond
- https://bettercarenetwork.org/news-updates/news/newly-installed-adoption-board-begins-processing-cases-left-for-years

## 3. Questions for CPA before building [To confirm]

1. The official stage list from application to final order, and who acts at each stage: CPA officer, supervisor, Board, court.
2. Home study / social investigation report contents and templates.
3. Required documents beyond Forms A and B: police clearance, birth and marriage certificates, financial proof, photos.
4. The consent process and forms for birth parents, and for the child above a certain age.
5. Is there a probation or placement period before the order, and how long is it?
6. Board meeting cadence, and how decisions and deferral reasons are recorded.
7. How the court order is registered, and which certificate is issued.
8. Foster care: is it a separate process (applications, approvals, placements, reviews)?
9. Data protection: who may see adoption records? The adoption register is normally sealed.

## 4. What Phase 6 built, and what still needs CPA confirmation

Built in Phase 6 (16 Dec 2026). Everything below is a demo; the stage list and the foster flow are drafts.

**Data** (`prisma/schema.prisma`, Phase 6 block), mirroring the forms:
- AdoptionApplication: type (adoption / foster), case category, region, status, marital status, reference `CPA-AD-2026-0001` / `CPA-FC-2026-0001`
- Part 2 fields that appear once on the form (current caregiver, relationship, current address, reason) are on the application
- AdoptionApplicant (1–2), AdoptionReference (2), AdoptionChild (1–4), AdoptionBirthParent (mother, father; all optional)
- AdoptionMedical (Form B): applicant, spouse, each child. Only the doctor, examination date and file name are stored; the doctor's answers are not
- AdoptionHomeStudy, AdoptionBoardDecision (approve / defer / reject plus reason, meeting date), AdoptionCourtOrder (court, order number, date)
- AdoptionEvent (timeline), AdoptionNote (staff only), and an AuditLog row for every case-file view

**Statuses** (`src/lib/adoption-statuses.ts`, one table, marked draft):
- Adoption: SUBMITTED → SCREENING → ASSESSMENT (home study) → BOARD_REVIEW → APPROVED / DEFERRED / REJECTED → COURT_PENDING → ORDER_GRANTED → CLOSED
- Foster (illustrative): SUBMITTED → SCREENING → ASSESSMENT → APPROVED / REJECTED → APPROVED_CARER
- The server refuses Board review without a home study, Board outcomes outside the decision endpoint, and ORDER_GRANTED without a court order

**Screens:**
- `/adoption/apply`: online Form A in 7 steps (type and region, applicants, references, children, birth parents, Form B medicals as file names, declaration). The declaration wording is copied from the 2025 form
- `/adoption/track`: the signed-in parent's own applications with a stage tracker. Notes, home study and Board reasons are not shown
- `/regulator/adoption`: case list by stage, region-scoped, child names masked as initials; case file with summary, people, documents, decisions, notes, timeline and recent views; one primary next action per status
- `/regulator/referrals`: day / night care referrals to a licensed centre in the child's region (open / placed / closed)
- `/regulator/protection`: view-only dashboard of fictional cases

**Assumptions (to confirm with CPA):**
1. The stage list and who acts at each stage. A CPA officer records the Board's decision; there is no Board login.
2. The case category ("for official use") is set by staff, default "Local".
3. Form B is required for each applicant and, for adoption, each child.
4. The foster flow, its form, and whether foster carers go to the Board.
5. Applicants choose their region; it decides which regional office handles the case.
6. Referral reasons, referral sources and protection categories are placeholder lists.
7. Who may see adoption records. The demo limits them to CPA officers for the case's region and administrators.

**Still open from section 3:** the home study template, extra documents (police clearance, birth and marriage certificates), birth-parent and child consent, any placement period before the order, how the order is registered, and the foster process.
