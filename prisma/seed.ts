/**
 * Seed the demo database for the Guyana CPA childcare portal
 * (Ministry of Human Services and Social Security · Childcare and
 * Protection Agency).
 *
 * All facility and person names are invented — check them against the
 * CPA register before a live demo.
 *
 * Personas (password demo1234):
 *   - applicant@demo.gov  Savitri Ramdeen  (provider, Region 4, 4 applications)
 *   - regulator@demo.gov  Roxanne Bacchus  (CPA licensing officer, Region 4)
 *   - inspector@demo.gov  Trevor Alleyne   (inspector, Regions 4 and 6)
 *   - admin@demo.gov      MHSSS Admin      (administrator, all regions)
 *   - parent@demo.gov     Candace Lewis    (working parent, Region 3)
 *
 * Re-run with: npm run db:reset
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CONTROL_CATALOG } from "../src/lib/compliance/controls";
import { DATA_MAP } from "../src/lib/compliance/classification";
import { CONFIG_DEFAULTS, LICENCE_TYPE_CODE, RATIO_DEFAULTS, REGIONS, findRegion, type LicenceType } from "../src/lib/guyana";
import { requiredDocs } from "../src/lib/documents";
import { calcLicenseFee, fmtMoney, formatLicenceNumber } from "../src/lib/format";
import { ageGroupFor, computeAward } from "../src/lib/subsidy";
import type { AppStatus } from "../src/lib/statuses";

const prisma = new PrismaClient();

const PASSWORD = "demo1234";

function dateAgo(days: number, hours = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hours);
  return d;
}
function daysFromNow(days: number, hours = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(d.getHours() + hours);
  return d;
}
function addMonths(d: Date, months: number): Date {
  const r = new Date(d);
  r.setMonth(r.getMonth() + months);
  return r;
}

async function main() {
  console.log("Seeding…");
  await wipe();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  // ── Regions ─────────────────────────────────────────────────
  await prisma.region.createMany({
    data: REGIONS.map((r) => ({ id: r.id, number: r.number, name: r.name, capital: r.capital })),
  });
  console.log("  ✓ Regions (10)");

  // ── Tenant + config ─────────────────────────────────────────
  const tenant = await prisma.tenant.create({
    data: {
      code: "GY",
      name: "Guyana",
      agencyName: "Ministry of Human Services and Social Security · Childcare and Protection Agency (CPA)",
      brandColor: "#0a2a4e",
    },
  });

  const cfg = (domain: string, key: string, value: unknown) => ({
    tenantId: tenant.id,
    domain,
    key,
    value: typeof value === "string" ? value : JSON.stringify(value),
  });
  await prisma.stateConfig.createMany({
    data: [
      // Licence fee per service type — ILLUSTRATIVE (amount not published).
      ...Object.entries(CONFIG_DEFAULTS.FEE).map(([k, v]) => cfg("FEE", k, v)),
      // Staff ratios per Regulation 18 — ratio values TO CONFIRM; max group 12 (under 2) / 26 (over 2).
      ...Object.entries(RATIO_DEFAULTS).map(([k, v]) => cfg("RATIO", k, v)),
      ...Object.entries(CONFIG_DEFAULTS.SPACE).map(([k, v]) => cfg("SPACE", k, v)),
      ...Object.entries(CONFIG_DEFAULTS.LICENCE).map(([k, v]) => cfg("LICENCE", k, v)),
      ...Object.entries(CONFIG_DEFAULTS.PENALTY).map(([k, v]) => cfg("PENALTY", k, v)),
      // Working-parent subsidy (2024 pilot) — eligibility rules to confirm.
      ...Object.entries(CONFIG_DEFAULTS.SUBSIDY).map(([k, v]) => cfg("SUBSIDY", k, v)),
    ],
  });

  // ── Users ──────────────────────────────────────────────────
  const OTHER_REGIONS = ["R1", "R2", "R3", "R5", "R6", "R7", "R8", "R9", "R10"];
  const user = (email: string, name: string, role: string, regionId: string | null, coverage: string[] = []) =>
    prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role,
        regionId,
        ...(coverage.length ? { coverageRegions: { connect: coverage.map((id) => ({ id })) } } : {}),
      },
    });

  const applicant = await user("applicant@demo.gov", "Savitri Ramdeen", "APPLICANT", "R4");
  const marcia = await user("marcia.fraser@example.com", "Marcia Fraser", "APPLICANT", "R7");
  const dennis = await user("dennis.hinds@example.com", "Dennis Hinds", "APPLICANT", "R9");
  const neesha = await user("neesha.mohamed@example.com", "Neesha Mohamed", "APPLICANT", "R6");
  const regulator = await user("regulator@demo.gov", "Roxanne Bacchus", "REGULATOR", "R4", ["R4"]);
  const officer2 = await user("kezia.persaud@example.com", "Kezia Persaud", "REGULATOR", "R6", OTHER_REGIONS);
  const inspector = await user("inspector@demo.gov", "Trevor Alleyne", "INSPECTOR", "R4", ["R4", "R6"]);
  const inspector2 = await user(
    "shawn.daniels@example.com",
    "Shawn Daniels",
    "INSPECTOR",
    "R2",
    OTHER_REGIONS.filter((r) => r !== "R6")
  );
  await user("admin@demo.gov", "MHSSS Admin", "ADMIN", null);
  const parent = await user("parent@demo.gov", "Candace Lewis", "PARENT", "R3");
  const parent2 = await user("ravi.singh@example.com", "Ravi Singh", "PARENT", "R4");

  console.log("  ✓ Users (11)");

  const officerFor = (regionId: string) => (regionId === "R4" ? regulator : officer2);
  const inspectorFor = (regionId: string) => (regionId === "R4" || regionId === "R6" ? inspector : inspector2);

  // Licence-number sequence per (type, region); persisted at the end so
  // the first number issued live continues from here.
  const seq = new Map<string, number>();
  const nextLicenceNumber = (type: LicenceType, regionId: string) => {
    const key = `${LICENCE_TYPE_CODE[type]}-${regionId}`;
    const n = (seq.get(key) ?? 0) + 1;
    seq.set(key, n);
    return formatLicenceNumber(type, regionId, n);
  };

  // ── The 12 seeded facilities / applications ─────────────────
  interface Seed {
    key: string;
    name: string;
    owner: { id: string };
    type: LicenceType;
    regionId: string;
    town: string;
    address: string;
    capacity: number;
    ages: string;
    status: AppStatus;
    centreOfExcellence?: boolean;
    acceptsSubsidy?: boolean;
    startedAgo: number; // days since the application was started
    feePaid?: boolean;
    phone: string;
  }

  const SEEDS: Seed[] = [
    { key: "hillside", name: "Hillside Children's Centre", owner: marcia, type: "DAY_CARE", regionId: "R1", town: "Mabaruma", address: "Lot 12 Hosororo Road", capacity: 30, ages: "1–2, 2–3, 3–5 years", status: "LICENSED", acceptsSubsidy: true, startedAgo: 240, feePaid: true, phone: "+592 777 5012" },
    { key: "tinytots", name: "Tiny Tots Day Care Centre", owner: marcia, type: "DAY_CARE", regionId: "R2", town: "Anna Regina", address: "Lot 4 Public Road", capacity: 40, ages: "1–2, 2–3, 3–5 years", status: "ASSESSMENT_SCHEDULED", startedAgo: 50, phone: "+592 771 4410" },
    { key: "mangotree", name: "Mango Tree Home Care", owner: neesha, type: "HOME_BASED", regionId: "R3", town: "Vreed-en-Hoop", address: "Lot 27 Best Village", capacity: 6, ages: "0–1, 1–2, 2–3 years", status: "SUBMITTED", startedAgo: 3, phone: "+592 264 2290" },
    { key: "ramdeen", name: "Ramdeen Home Care", owner: applicant, type: "HOME_BASED", regionId: "R4", town: "Diamond, East Bank Demerara", address: "Lot 88 Diamond New Scheme", capacity: 6, ages: "0–1, 1–2, 2–3 years", status: "DRAFT", startedAgo: 1, phone: "+592 216 0101" },
    { key: "kaieteur", name: "Kaieteur Kids Day Care Centre", owner: applicant, type: "DAY_CARE", regionId: "R4", town: "Campbellville, Georgetown", address: "Lot 41 Sheriff Street", capacity: 45, ages: "1–2, 2–3, 3–5 years", status: "UNDER_REVIEW", startedAgo: 6, phone: "+592 227 4123" },
    { key: "discovery", name: "Discovery Kids Centre", owner: applicant, type: "DAY_CARE", regionId: "R4", town: "Kitty, Georgetown", address: "Lot 9 Pike Street", capacity: 60, ages: "0–1, 1–2, 2–3, 3–5 years", status: "ASSESSMENT_COMPLETE", startedAgo: 45, phone: "+592 226 1990" },
    { key: "sunrise", name: "Sunrise Day Care Centre", owner: applicant, type: "DAY_CARE", regionId: "R4", town: "Bel Air Park, Georgetown", address: "Lot 3 Duncan Street", capacity: 50, ages: "0–1, 1–2, 2–3, 3–5 years", status: "LICENSED", centreOfExcellence: true, acceptsSubsidy: true, startedAgo: 150, feePaid: true, phone: "+592 225 8800" },
    { key: "acorn", name: "Acorn Home Care", owner: dennis, type: "HOME_BASED", regionId: "R5", town: "Fort Wellington", address: "Lot 15 Main Road", capacity: 6, ages: "1–2, 2–3, 3–5 years", status: "LICENSED", acceptsSubsidy: true, startedAgo: 90, feePaid: true, phone: "+592 232 0450" },
    { key: "mohamed", name: "Mohamed Family Care", owner: neesha, type: "HOME_BASED", regionId: "R6", town: "New Amsterdam", address: "Lot 61 Strand", capacity: 6, ages: "1–2, 2–3 years", status: "REGISTERED", startedAgo: 30, phone: "+592 333 2611" },
    { key: "bartica", name: "Bartica Early Learning Centre", owner: marcia, type: "DAY_CARE", regionId: "R7", town: "Bartica", address: "Lot 7 Second Avenue", capacity: 35, ages: "2–3, 3–5 years", status: "LICENSED", centreOfExcellence: true, acceptsSubsidy: true, startedAgo: 360, feePaid: true, phone: "+592 455 2207" },
    { key: "hinds", name: "Hinds Home Care", owner: dennis, type: "HOME_BASED", regionId: "R9", town: "Lethem", address: "Lot 2 Culvert City", capacity: 6, ages: "1–2, 2–3, 3–5 years", status: "LICENSED", startedAgo: 65, feePaid: false, phone: "+592 772 2034" },
    { key: "littlestars", name: "Little Stars Home Care", owner: neesha, type: "HOME_BASED", regionId: "R10", town: "Linden", address: "Lot 19 Mackenzie", capacity: 6, ages: "0–1, 1–2 years", status: "DOCS_REQUESTED", startedAgo: 12, phone: "+592 444 6120" },
    // ── BEGIN staff-console demo rows (Phase 3 staff agent) ──
    // Region 4 cases so regulator@demo.gov can demo triage and external checks.
    // Invented names; not real centres.
    { key: "rainbow", name: "Rainbow Steps Day Care Centre", owner: dennis, type: "DAY_CARE", regionId: "R4", town: "Providence, East Bank Demerara", address: "Lot 22 Providence Public Road", capacity: 35, ages: "1–2, 2–3, 3–5 years", status: "SUBMITTED", startedAgo: 2, phone: "+592 265 3310" },
    { key: "seabreeze", name: "Sea Breeze Home Care", owner: marcia, type: "HOME_BASED", regionId: "R4", town: "Mahaica, East Coast Demerara", address: "Lot 5 Mahaica Village", capacity: 6, ages: "1–2, 2–3, 3–5 years", status: "EXTERNAL_CHECKS", startedAgo: 14, phone: "+592 270 1185" },
    // ── END staff-console demo rows ──
  ];

  // Ordered path through the flow; each seeded app walks it up to its status.
  const PATH: AppStatus[] = [
    "DRAFT",
    "SUBMITTED",
    "UNDER_REVIEW",
    "EXTERNAL_CHECKS",
    "REGISTERED",
    "ASSESSMENT_SCHEDULED",
    "ASSESSMENT_COMPLETE",
    "LICENSED",
  ];

  const facilityByKey: Record<string, { id: string; name: string; licenseType: string; centreOfExcellence: boolean }> = {};
  let licensed = 0;

  for (const s of SEEDS) {
    const region = findRegion(s.regionId)!;
    const officer = officerFor(s.regionId);
    const insp = inspectorFor(s.regionId);
    const target = s.status === "DOCS_REQUESTED" ? "UNDER_REVIEW" : s.status;
    const steps = PATH.slice(0, PATH.indexOf(target) + 1);
    // Spread the steps from startedAgo down to ~1 day ago.
    const span = Math.max(s.startedAgo - 1, 0);
    const at = (i: number) => dateAgo(Math.round(s.startedAgo - (span * i) / Math.max(steps.length - 1, 1)), i === 0 ? 0 : 2);
    const stepAt: Partial<Record<AppStatus, Date>> = {};
    steps.forEach((st, i) => (stepAt[st] = at(i)));

    const events: any[] = [];
    steps.forEach((st, i) => {
      const when = stepAt[st]!;
      const from = i === 0 ? null : steps[i - 1];
      const actorId =
        st === "DRAFT" || st === "SUBMITTED"
          ? s.owner.id
          : st === "ASSESSMENT_COMPLETE"
          ? insp.id
          : officer.id;
      if (st === "EXTERNAL_CHECKS") {
        events.push({ eventType: "NOTE", actorId, note: "Sent to Guyana Fire Service and public health for checks", createdAt: when });
      }
      if (st === "REGISTERED") {
        events.push({ eventType: "EXTERNAL_CHECK", actorId, note: "Fire Service check: passed", createdAt: when });
        events.push({ eventType: "EXTERNAL_CHECK", actorId, note: "Public health check: passed", createdAt: when });
      }
      if (st === "ASSESSMENT_SCHEDULED") {
        events.push({ eventType: "INSPECTION_SCHEDULED", fromStatus: from, toStatus: st, actorId, note: "Performance Monitoring Assessment scheduled", createdAt: when });
        return;
      }
      if (st === "ASSESSMENT_COMPLETE") {
        events.push({ eventType: "INSPECTION_COMPLETED", fromStatus: from, toStatus: st, actorId, note: "Assessment passed — centre meets the Minimum Standards", createdAt: when });
        return;
      }
      if (st === "LICENSED") {
        events.push({ eventType: "LICENSE_ISSUED", fromStatus: from, toStatus: st, actorId, note: "Licence issued", createdAt: when });
        return;
      }
      events.push({
        eventType: "STATUS_CHANGE",
        fromStatus: from,
        toStatus: st,
        actorId,
        note: st === "DRAFT" ? "Application started" : st === "SUBMITTED" ? "Application submitted for review" : st === "UNDER_REVIEW" ? "Started review" : undefined,
        createdAt: when,
      });
    });

    // Documents
    const docsAt = stepAt.SUBMITTED ?? stepAt.DRAFT!;
    let documents: any[] = [];
    if (s.status !== "DRAFT") {
      documents = requiredDocs(s.type).map((d) => ({
        kind: d.code,
        fileName: `${d.code.toLowerCase()}.pdf`,
        sizeBytes: 80000 + d.code.length * 9000,
        status: PATH.indexOf(target) >= PATH.indexOf("EXTERNAL_CHECKS") ? "ACCEPTED" : "PENDING",
        uploadedAt: docsAt,
      }));
    } else {
      documents = [
        { kind: "PHOTO_ID", fileName: "national_id_ramdeen.pdf", sizeBytes: 184320, status: "PENDING", uploadedAt: dateAgo(0, 20) },
        { kind: "OWNERSHIP_PROOF", fileName: "transport_lot88_diamond.pdf", sizeBytes: 422960, status: "PENDING", uploadedAt: dateAgo(0, 20) },
      ];
    }
    if (s.key === "kaieteur") {
      // Under review: about half accepted so far.
      documents = documents.map((d, i) => ({ ...d, status: i % 2 === 0 ? "ACCEPTED" : "PENDING" }));
      events.push({ eventType: "DOC_REVIEW", actorId: officer.id, note: `Accepted: ${Math.ceil(documents.length / 2)} of ${documents.length} documents`, createdAt: dateAgo(0, 4) });
    }
    let reviewerNotes: string | undefined;
    if (s.key === "littlestars") {
      reviewerNotes = "Food handler's certificate has expired. Please upload a current certificate and resubmit.";
      documents = documents.map((d) =>
        d.kind === "FOOD_HANDLER_CERT"
          ? { ...d, fileName: "food_handler_certificate_2024.pdf", status: "REJECTED", reviewerNote: "Certificate expired in October 2026. Please upload a current food handler's certificate." }
          : { ...d, status: "ACCEPTED" }
      );
      events.push({ eventType: "DOC_REVIEW", actorId: officer.id, note: "Rejected: food handler's certificate (expired)", createdAt: dateAgo(2) });
      events.push({ eventType: "STATUS_CHANGE", fromStatus: "UNDER_REVIEW", toStatus: "DOCS_REQUESTED", actorId: officer.id, note: reviewerNotes, createdAt: dateAgo(2) });
    }

    const isLicensed = s.status === "LICENSED";
    const fee = calcLicenseFee(s.type);
    const issuedAt = stepAt.LICENSED;
    if (isLicensed && s.feePaid) {
      events.push({ eventType: "NOTE", actorId: s.owner.id, note: `Licence fee paid (${fmtMoney(fee)})`, createdAt: issuedAt });
    }

    // Facility exists once licensed.
    let facilityId: string | undefined;
    if (isLicensed) {
      const facility = await prisma.facility.create({
        data: {
          name: s.name,
          licenseType: s.type,
          addressLine1: s.address,
          city: s.town,
          state: `Region ${region.number}`,
          zip: "",
          county: region.name,
          regionId: s.regionId,
          capacity: s.capacity,
          ages: s.ages,
          phone: s.phone,
          email: s.name.toLowerCase().replace(/[^a-z]/g, "") + "@example.gy",
          status: "ACTIVE",
          ownerId: s.owner.id,
          centreOfExcellence: !!s.centreOfExcellence,
          acceptsCaps: !!s.acceptsSubsidy,
        },
      });
      facilityId = facility.id;
      facilityByKey[s.key] = facility;
    }

    const app = await prisma.application.create({
      data: {
        applicantId: s.owner.id,
        facilityId,
        licenseType: s.type,
        status: s.status,
        regionId: s.regionId,
        centerName: s.name,
        addressLine1: s.address,
        city: s.town,
        state: `Region ${region.number}`,
        zip: "",
        county: region.name,
        ownershipType: s.type === "HOME_BASED" ? "INDIVIDUAL" : "BUSINESS",
        proposedCapacity: s.capacity,
        proposedAges: s.ages,
        hoursOfOperation: "7:00 – 17:30",
        daysOfOperation: "Monday – Friday",
        contactPhone: s.phone,
        contactEmail: s.name.toLowerCase().replace(/[^a-z]/g, "") + "@example.gy",
        submittedAt: stepAt.SUBMITTED ?? null,
        reviewerId: stepAt.UNDER_REVIEW ? officer.id : null,
        reviewerNotes,
        decidedAt: issuedAt ?? null,
        feeAmount: isLicensed ? fee : null,
        feePaidAt: isLicensed && s.feePaid ? issuedAt : null,
        documents: { create: documents },
        events: { create: events },
      },
    });

    // External checks (Fire Service + public health) once sent.
    if (stepAt.EXTERNAL_CHECKS) {
      const done = !!stepAt.REGISTERED;
      for (const agency of ["FIRE_SERVICE", "PUBLIC_HEALTH"]) {
        await prisma.externalCheck.create({
          data: {
            applicationId: app.id,
            agency,
            status: done ? "PASSED" : "PENDING",
            reference: done
              ? agency === "FIRE_SERVICE"
                ? `GFS-${region.id}-2026-${String(100 + PATH.indexOf(target) * 7 + s.capacity).padStart(4, "0")}`
                : `EHD-${region.id}-2026-${String(200 + s.capacity).padStart(4, "0")}`
              : null,
            requestedAt: stepAt.EXTERNAL_CHECKS,
            completedAt: done ? stepAt.REGISTERED : null,
            recordedById: done ? officer.id : null,
          },
        });
      }
    }

    // Assessments
    if (s.status === "ASSESSMENT_SCHEDULED") {
      await prisma.inspection.create({
        data: { applicationId: app.id, inspectorId: insp.id, scheduledFor: daysFromNow(3, 0) },
      });
    }
    if (stepAt.ASSESSMENT_COMPLETE) {
      await prisma.inspection.create({
        data: {
          applicationId: app.id,
          inspectorId: insp.id,
          scheduledFor: stepAt.ASSESSMENT_SCHEDULED!,
          completedAt: stepAt.ASSESSMENT_COMPLETE,
          outcome: "PASSED",
          notes: "Centre meets the Early Childhood Development Minimum Service Standards.",
        },
      });
    }

    // Licence
    if (isLicensed && facilityId && issuedAt) {
      await prisma.license.create({
        data: {
          facilityId,
          applicationId: app.id,
          licenseNumber: nextLicenceNumber(s.type, s.regionId),
          licenseType: s.type,
          capacity: s.capacity,
          issuedAt,
          expiresAt: addMonths(issuedAt, CONFIG_DEFAULTS.LICENCE.VALIDITY_MONTHS),
          feeAmount: fee,
          feePaidAt: s.feePaid ? issuedAt : null,
          status: "ACTIVE",
        },
      });
      licensed++;
    }
  }

  // ── BEGIN staff-console demo rows (Phase 3 staff agent): provisional licence ──
  // Region 4 centre on a provisional licence that expires in 12 days, so the
  // officer dashboard can show "provisional expiring". Invented name.
  {
    const region = findRegion("R4")!;
    const issuedAt = dateAgo(78);
    const expiresAt = daysFromNow(12);
    const fee = calcLicenseFee("DAY_CARE");
    const assessedAt = dateAgo(80);
    const facility = await prisma.facility.create({
      data: {
        name: "Little Explorers Day Care Centre",
        licenseType: "DAY_CARE",
        addressLine1: "Lot 14 Lamaha Street",
        city: "Queenstown, Georgetown",
        state: `Region ${region.number}`,
        zip: "",
        county: region.name,
        regionId: "R4",
        capacity: 30,
        ages: "2–3, 3–5 years",
        phone: "+592 223 0475",
        email: "littleexplorers@example.gy",
        status: "ACTIVE",
        ownerId: neesha.id,
      },
    });
    const ev = (eventType: string, at: Date, actorId: string, note?: string, fromStatus?: string, toStatus?: string) => ({
      eventType, createdAt: at, actorId, note, fromStatus, toStatus,
    });
    const app = await prisma.application.create({
      data: {
        applicantId: neesha.id,
        facilityId: facility.id,
        licenseType: "DAY_CARE",
        status: "PROVISIONAL",
        regionId: "R4",
        centerName: facility.name,
        addressLine1: facility.addressLine1,
        city: facility.city,
        state: facility.state,
        zip: "",
        county: region.name,
        ownershipType: "BUSINESS",
        proposedCapacity: 30,
        proposedAges: facility.ages,
        hoursOfOperation: "7:00 – 17:30",
        daysOfOperation: "Monday – Friday",
        contactPhone: facility.phone,
        contactEmail: facility.email,
        submittedAt: dateAgo(120),
        reviewerId: regulator.id,
        decidedAt: issuedAt,
        feeAmount: fee,
        documents: {
          create: requiredDocs("DAY_CARE").map((d) => ({
            kind: d.code, fileName: `${d.code.toLowerCase()}.pdf`, sizeBytes: 90000, status: "ACCEPTED", uploadedAt: dateAgo(120),
          })),
        },
        events: {
          create: [
            ev("STATUS_CHANGE", dateAgo(120), neesha.id, "Application submitted for review", "DRAFT", "SUBMITTED"),
            ev("STATUS_CHANGE", dateAgo(115), regulator.id, "Started review", "SUBMITTED", "UNDER_REVIEW"),
            ev("STATUS_CHANGE", dateAgo(108), regulator.id, "Sent to Guyana Fire Service and public health for checks", "UNDER_REVIEW", "EXTERNAL_CHECKS"),
            ev("STATUS_CHANGE", dateAgo(95), regulator.id, "Registered: external checks passed", "EXTERNAL_CHECKS", "REGISTERED"),
            ev("INSPECTION_SCHEDULED", dateAgo(88), regulator.id, "Assessment scheduled", "REGISTERED", "ASSESSMENT_SCHEDULED"),
            ev("INSPECTION_COMPLETED", assessedAt, inspector.id, "Assessment outcome: compliance notice", "ASSESSMENT_SCHEDULED", "COMPLIANCE_NOTICE"),
            ev("LICENSE_ISSUED", issuedAt, regulator.id, "Provisional licence issued for up to 3 months.", "COMPLIANCE_NOTICE", "PROVISIONAL"),
          ],
        },
      },
    });
    for (const agency of ["FIRE_SERVICE", "PUBLIC_HEALTH"]) {
      await prisma.externalCheck.create({
        data: {
          applicationId: app.id, agency, status: "PASSED",
          reference: agency === "FIRE_SERVICE" ? "GFS-R4-2026-0331" : "EHD-R4-2026-0230",
          requestedAt: dateAgo(108), completedAt: dateAgo(96), recordedById: regulator.id,
        },
      });
    }
    await prisma.inspection.create({
      data: {
        applicationId: app.id, inspectorId: inspector.id, scheduledFor: dateAgo(80, 2), completedAt: assessedAt,
        outcome: "PASSED_WITH_DEFICIENCIES",
        findings: {
          create: [
            { indicatorCode: "EMERGENCY", description: "No fire drill recorded in the last three months.", severity: "B", correctable: true },
            { indicatorCode: "RECORDS", description: "Attendance register incomplete for two weeks.", severity: "B", correctable: true },
          ],
        },
      },
    });
    await prisma.license.create({
      data: {
        facilityId: facility.id, applicationId: app.id, licenseNumber: nextLicenceNumber("DAY_CARE", "R4"),
        licenseType: "DAY_CARE", capacity: 30, issuedAt, expiresAt, feeAmount: fee, status: "ACTIVE", provisional: true,
      },
    });
  }
  // ── END staff-console demo rows ──

  // Persist the licence-number counters.
  await prisma.licenceSequence.createMany({
    data: Array.from(seq.entries()).map(([id, lastValue]) => {
      const [typeCode, regionId] = id.split("-");
      return { id, typeCode, regionId, lastValue };
    }),
  });

  console.log(`  ✓ Applications (${SEEDS.length} + 1 provisional) · licences (${licensed}) · external checks · assessments`);

  const sunrise = facilityByKey.sunrise;
  const acorn = facilityByKey.acorn;
  const hillside = facilityByKey.hillside;
  const hinds = facilityByKey.hinds;

  // ── Background checks (police clearance) ──────────────────────────
  const bgChecks = [
    { subjectId: applicant.id, facilityId: sunrise.id, applicantType: "DIRECTOR", status: "DETERMINATION_COMPREHENSIVE", determinationType: "COMPREHENSIVE", outcome: "SATISFACTORY", appliedAgo: 80, fingerAgo: 70, decidedAgo: 50, expiresInDays: 5 * 365 - 50 },
    { subjectId: marcia.id, facilityId: null, applicantType: "DIRECTOR", status: "SEARCHES_IN_PROGRESS", appliedAgo: 5, fingerAgo: 2, decidedAgo: null, expiresInDays: null },
    { subjectId: dennis.id, facilityId: null, applicantType: "EMPLOYEE", status: "DETERMINATION_NATIONAL", determinationType: "NATIONAL", outcome: "SATISFACTORY", appliedAgo: 12, fingerAgo: 8, decidedAgo: 4, expiresInDays: 41 },
    { subjectId: parent.id, facilityId: null, applicantType: "RESIDENT_17PLUS", status: "UNSATISFACTORY", determinationType: "COMPREHENSIVE", outcome: "UNSATISFACTORY", reasonCode: "FELONY_OTHER", reasonText: "Conviction on record (mitigable). Applicant may appeal to the CPA.", appealEligible: true, appliedAgo: 30, fingerAgo: 25, decidedAgo: 12, expiresInDays: null },
    { subjectId: neesha.id, facilityId: null, applicantType: "DIRECTOR", status: "LIVESCAN_SCHEDULED", appliedAgo: 2, fingerAgo: null, decidedAgo: null, expiresInDays: null },
  ] as const;
  for (const bc of bgChecks as readonly any[]) {
    const ueid = "GPF-" + Math.floor(100000000 + Math.random() * 900000000);
    await prisma.backgroundCheck.create({
      data: {
        subjectId: bc.subjectId,
        facilityId: bc.facilityId,
        applicantType: bc.applicantType,
        ueid,
        vendor: "Guyana Police Force",
        status: bc.status,
        determinationType: bc.determinationType,
        outcome: bc.outcome,
        reasonCode: bc.reasonCode,
        reasonText: bc.reasonText,
        appealEligible: bc.appealEligible,
        appliedAt: dateAgo(bc.appliedAgo),
        fingerprintedAt: bc.fingerAgo != null ? dateAgo(bc.fingerAgo) : null,
        decidedAt: bc.decidedAgo != null ? dateAgo(bc.decidedAgo) : null,
        expiresAt: bc.expiresInDays != null ? daysFromNow(bc.expiresInDays) : null,
        events: {
          create: [
            { eventType: "APPLICATION_SUBMITTED", note: "Police clearance requested in portal", createdAt: dateAgo(bc.appliedAgo) },
            ...(bc.fingerAgo != null
              ? [{ eventType: "BIOMETRICS_CAPTURED", note: `Fingerprints taken · ref ${ueid}`, createdAt: dateAgo(bc.fingerAgo) }]
              : []),
            ...(bc.decidedAgo != null
              ? [{
                  eventType: bc.outcome === "SATISFACTORY" ? "DETERMINATION_ISSUED" : "UNSATISFACTORY_ISSUED",
                  note:
                    bc.outcome === "SATISFACTORY"
                      ? `${bc.determinationType} determination — SATISFACTORY`
                      : `Unsatisfactory determination · ${bc.reasonText ?? ""}`,
                  createdAt: dateAgo(bc.decidedAgo),
                }]
              : []),
          ],
        },
      },
    });
  }
  console.log("  ✓ Background checks (5)");

  // ── Enforcement (fine G$50,000 per the Regulations) ─────────────────
  const FINE = CONFIG_DEFAULTS.PENALTY.NONCOMPLIANCE_FINE_GYD;
  const aaCases = [
    {
      facility: hillside, caseNumber: "CPA-EN-2026-0014", category: "INTERMEDIATE", actionType: "FINE",
      violationClass: "C", historyLevel: "II", status: "RESPONSE_PENDING", fineAmount: FINE, fineDueAt: daysFromNow(20),
      findings: [
        { ruleCode: "Reg. 18", description: "Staff-to-child ratio exceeded in the 1–2 years room", severity: "C" },
        { ruleCode: "Reg. 18", description: "Two caregivers without a current first aid certificate", severity: "C" },
      ],
      issuedAgo: 5,
    },
    {
      facility: acorn, caseNumber: "CPA-EN-2025-0098", category: "PREVENTION", actionType: "CITATION",
      violationClass: "B", historyLevel: "I", status: "RESOLVED_SETTLED", fineAmount: 0,
      findings: [{ ruleCode: "Reg. 19", description: "Licence not displayed in a visible location", severity: "A" }],
      issuedAgo: 120, resolvedAt: dateAgo(90),
    },
    {
      facility: hinds, caseNumber: "CPA-EN-2026-0021", category: "INTERMEDIATE", actionType: "RESTRICTED_LICENSE",
      violationClass: "C", historyLevel: "III", status: "APPEAL_PENDING", fineAmount: FINE, fineDueAt: daysFromNow(10),
      appealFiledAt: dateAgo(2), hearingScheduledAt: daysFromNow(35),
      findings: [
        { ruleCode: "Reg. 18", description: "Behaviour-management policy not followed — confirmed by parent complaint", severity: "C" },
        { ruleCode: "Reg. 18", description: "Fire drill records incomplete", severity: "B" },
      ],
      issuedAgo: 10,
    },
  ];
  for (const aa of aaCases as any[]) {
    await prisma.adverseAction.create({
      data: {
        facilityId: aa.facility.id,
        issuerId: officer2.id, // Hillside (R1), Acorn (R5), Hinds (R9) are outside Region 4
        caseNumber: aa.caseNumber,
        category: aa.category,
        actionType: aa.actionType,
        violationClass: aa.violationClass,
        historyLevel: aa.historyLevel,
        status: aa.status,
        fineAmount: aa.fineAmount,
        fineDueAt: aa.fineDueAt,
        appealFiledAt: aa.appealFiledAt,
        hearingScheduledAt: aa.hearingScheduledAt,
        resolvedAt: aa.resolvedAt,
        createdAt: dateAgo(aa.issuedAgo),
        findings: { create: aa.findings.map((f: any) => ({ ...f })) },
      },
    });
  }
  console.log("  ✓ Enforcement cases (3)");

  // ══ Phase 5: working-parent childcare subsidy (G$ per child for 3 months) ══
  // Cases sit at the centre each family chose; the case's region is the
  // centre's region, so the Region 4 officer sees the Sunrise cases.
  const bartica = facilityByKey.bartica;
  const subParent = (email: string, name: string, regionId: string) => user(email, name, "PARENT", regionId);
  const alicia = await subParent("alicia.thomas@example.com", "Alicia Thomas", "R4");
  const devon = await subParent("devon.charles@example.com", "Devon Charles", "R4");
  const natasha = await subParent("natasha.ali@example.com", "Natasha Ali", "R5");
  const joel = await subParent("joel.williams@example.com", "Joel Williams", "R7");
  const priya = await subParent("priya.ramsaroop@example.com", "Priya Ramsaroop", "R1");

  type SeedChild = { firstName: string; lastName: string; dob: Date; noBirthCert?: boolean };
  const subsidyCase = async (o: {
    parentId: string;
    caseNumber: string;
    status: "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "DECLINED" | "ENDED";
    centre: { id: string };
    centreRegion: string;
    phone: string;
    employer: string;
    job: string;
    hours: number;
    children: SeedChild[];
    submittedAgo: number;
    reviewAgo?: number;
    decidedAgo?: number;
    decidedBy?: string;
    periodStartAgo?: number;
    declineReason?: string;
    noProofOfWork?: boolean;
  }) => {
    const submittedAt = dateAgo(o.submittedAgo);
    const award =
      o.periodStartAgo != null
        ? computeAward(o.children.length, dateAgo(o.periodStartAgo), CONFIG_DEFAULTS.SUBSIDY.AMOUNT_PER_CHILD_GYD, CONFIG_DEFAULTS.SUBSIDY.PERIOD_MONTHS)
        : null;
    const app = await prisma.capsApplication.create({
      data: {
        applicantId: o.parentId,
        caseNumber: o.caseNumber,
        status: o.status,
        householdSize: 1 + o.children.length,
        activityType: "EMPLOYMENT",
        activityHoursPerWeek: o.hours,
        county: findRegion(o.centreRegion)!.name,
        submittedAt,
        parentPhone: o.phone,
        employerName: o.employer,
        jobTitle: o.job,
        chosenFacilityId: o.centre.id,
        reviewStartedAt: o.reviewAgo != null ? dateAgo(o.reviewAgo) : null,
        decidedAt: o.decidedAgo != null ? dateAgo(o.decidedAgo) : null,
        decidedById: o.decidedBy ?? null,
        declineReason: o.declineReason ?? null,
        awardPerChildGyd: award?.perChild ?? null,
        awardTotalGyd: award?.total ?? null,
        periodStart: award?.start ?? null,
        periodEnd: award?.end ?? null,
        certifiedUntil: award?.end ?? null,
        endedAt: o.status === "ENDED" ? award?.end ?? null : null,
        documents: {
          create: [
            { kind: "PARENT_ID", fileName: "national-id-card.jpg" },
            ...(o.noProofOfWork ? [] : [{ kind: "PROOF_OF_WORK", fileName: "job-letter.pdf" }]),
          ],
        },
      },
    });
    for (const ch of o.children) {
      const child = await prisma.capsChild.create({
        data: {
          applicationId: app.id,
          firstName: ch.firstName,
          lastName: ch.lastName,
          dateOfBirth: ch.dob,
          ageGroup: ageGroupFor(ch.dob, submittedAt),
        },
      });
      if (!ch.noBirthCert) {
        await prisma.capsDocument.create({
          data: {
            applicationId: app.id,
            kind: "BIRTH_CERTIFICATE",
            childId: child.id,
            fileName: `birth-certificate-${ch.firstName.toLowerCase()}.jpg`,
          },
        });
      }
    }
    return app;
  };

  const lewisKids: SeedChild[] = [
    { firstName: "Zara", lastName: "Lewis", dob: yearsAgo(2.5) },
    { firstName: "Theo", lastName: "Lewis", dob: yearsAgo(4.5) },
  ];
  // Candace Lewis (parent@demo.gov, Region 3) chose Sunrise (Region 4).
  // First award has ended; the current one ends in about 10 days (renewal due).
  await subsidyCase({
    parentId: parent.id, caseNumber: "CPA-SUB-2026-000412", status: "ENDED", centre: sunrise, centreRegion: "R4",
    phone: "+592 600 1234", employer: "Riverside Packaging", job: "Packing supervisor", hours: 40,
    children: lewisKids, submittedAgo: 200, reviewAgo: 196, decidedAgo: 192, decidedBy: regulator.id, periodStartAgo: 192,
  });
  await subsidyCase({
    parentId: parent.id, caseNumber: "CPA-SUB-2026-001234", status: "APPROVED", centre: sunrise, centreRegion: "R4",
    phone: "+592 600 1234", employer: "Riverside Packaging", job: "Packing supervisor", hours: 40,
    children: lewisKids, submittedAgo: 88, reviewAgo: 86, decidedAgo: 82, decidedBy: regulator.id, periodStartAgo: 82,
  });
  // Region 4 queue (Sunrise)
  await subsidyCase({
    parentId: parent2.id, caseNumber: "CPA-SUB-2026-001801", status: "SUBMITTED", centre: sunrise, centreRegion: "R4",
    phone: "+592 611 4402", employer: "Eastside Electrical Services", job: "Electrician", hours: 40,
    children: [{ firstName: "Hana", lastName: "Singh", dob: yearsAgo(1.5) }], submittedAgo: 2,
  });
  await subsidyCase({
    parentId: alicia.id, caseNumber: "CPA-SUB-2026-001777", status: "UNDER_REVIEW", centre: sunrise, centreRegion: "R4",
    phone: "+592 622 9081", employer: "Bourda Market Stall 14", job: "Vendor (self-employed)", hours: 48,
    children: [
      { firstName: "Malik", lastName: "Thomas", dob: yearsAgo(3) },
      { firstName: "Amaya", lastName: "Thomas", dob: yearsAgo(1), noBirthCert: true },
    ],
    submittedAgo: 6, reviewAgo: 4,
  });
  await subsidyCase({
    parentId: devon.id, caseNumber: "CPA-SUB-2026-001650", status: "DECLINED", centre: sunrise, centreRegion: "R4",
    phone: "+592 633 7710", employer: "Not given", job: "Not given", hours: 10,
    children: [{ firstName: "Kyle", lastName: "Charles", dob: yearsAgo(7) }],
    submittedAgo: 20, reviewAgo: 18, decidedAgo: 15, decidedBy: regulator.id, noProofOfWork: true,
    declineReason: "No proof of work, and the child is over the age limit.",
  });
  // Other regions (not visible to the Region 4 officer)
  await subsidyCase({
    parentId: natasha.id, caseNumber: "CPA-SUB-2026-001815", status: "SUBMITTED", centre: acorn, centreRegion: "R5",
    phone: "+592 644 2201", employer: "Coastal Rice Traders", job: "Bookkeeper", hours: 40,
    children: [{ firstName: "Zayn", lastName: "Ali", dob: yearsAgo(2) }], submittedAgo: 1,
  });
  await subsidyCase({
    parentId: joel.id, caseNumber: "CPA-SUB-2026-001702", status: "DECLINED", centre: bartica, centreRegion: "R7",
    phone: "+592 655 3390", employer: "Riverbank Boat Repairs", job: "Mechanic", hours: 45,
    children: [{ firstName: "Leah", lastName: "Williams", dob: yearsAgo(4) }],
    submittedAgo: 25, reviewAgo: 22, decidedAgo: 21, decidedBy: officer2.id, noProofOfWork: true,
    declineReason: "Job letter not provided.",
  });
  await subsidyCase({
    parentId: priya.id, caseNumber: "CPA-SUB-2026-001520", status: "APPROVED", centre: hillside, centreRegion: "R1",
    phone: "+592 666 1145", employer: "Northwest Health Clinic", job: "Nurse", hours: 40,
    children: [
      { firstName: "Arjun", lastName: "Ramsaroop", dob: yearsAgo(5) },
      { firstName: "Divya", lastName: "Ramsaroop", dob: yearsAgo(3) },
      { firstName: "Ravi", lastName: "Ramsaroop", dob: yearsAgo(1) },
    ],
    submittedAgo: 40, reviewAgo: 38, decidedAgo: 35, decidedBy: officer2.id, periodStartAgo: 35,
  });
  console.log("  ✓ Subsidy parents (5 more, 16 users in all)");
  // ══ end Phase 5 subsidy cases ══

  const monthAgo = (n: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() - n);
    d.setDate(1);
    return d;
  };
  await prisma.capsPayment.createMany({
    data: [
      { facilityId: sunrise.id, periodStart: monthAgo(2), periodEnd: monthAgo(1), totalChildren: 4, totalDaysAttended: 42, amount: 200000, status: "PAID", paidAt: dateAgo(28) },
      { facilityId: sunrise.id, periodStart: monthAgo(1), periodEnd: monthAgo(0), totalChildren: 5, totalDaysAttended: 48, amount: 250000, status: "PAID", paidAt: dateAgo(2) },
      { facilityId: sunrise.id, periodStart: monthAgo(0), periodEnd: daysFromNow(15), totalChildren: 5, totalDaysAttended: 9, amount: 250000, status: "PENDING", paidAt: null },
      { facilityId: acorn.id, periodStart: monthAgo(2), periodEnd: monthAgo(1), totalChildren: 3, totalDaysAttended: 60, amount: 150000, status: "PAID", paidAt: dateAgo(28) },
      { facilityId: acorn.id, periodStart: monthAgo(1), periodEnd: monthAgo(0), totalChildren: 3, totalDaysAttended: 62, amount: 150000, status: "PAID", paidAt: dateAgo(2) },
      { facilityId: acorn.id, periodStart: monthAgo(0), periodEnd: daysFromNow(15), totalChildren: 3, totalDaysAttended: 10, amount: 150000, status: "PENDING", paidAt: null },
    ],
  });
  console.log("  ✓ Subsidy cases (8) and provider payments");

  void inspector2;
  // ════════════════════════════════════════════════════════════════════
  //   COMPLIANCE SCAFFOLDING — seed the placeholders so the auditor
  //   dashboards have something to render.  None of this represents a
  //   real ATO; it represents the placeholders an ATO would fill.
  // ════════════════════════════════════════════════════════════════════

  await prisma.complianceControl.createMany({
    data: CONTROL_CATALOG.map((c) => ({
      framework: c.framework,
      controlCode: c.controlCode,
      family: c.family,
      title: c.title,
      description: c.description,
      implementationStatus: c.implementationStatus,
      inheritedFrom: c.inheritedFrom,
      notes: c.notes,
    })),
  });

  await prisma.dataClassification.createMany({
    data: DATA_MAP.map((f) => ({
      table: f.table,
      field: f.field,
      category: f.category,
      legalBasis: f.legalBasis,
      retentionDays: f.retentionDays,
      encryptionMode: f.encryptionMode,
      maskingRule: f.maskingRule,
      notes: f.notes,
      reviewedAt: dateAgo(30),
      reviewedBy: "admin@demo.gov",
    })),
  });

  await prisma.retentionPolicy.createMany({
    data: [
      { resourceType: "AuditLog", retentionDays: 1095, disposition: "ARCHIVE", legalCitation: "FedRAMP Mod AU-11", approvedBy: "Aegis Admin", approvedAt: dateAgo(60) },
      { resourceType: "Document", retentionDays: 2555, disposition: "ARCHIVE", legalCitation: "GA OCGA Title 49-5", approvedBy: "Aegis Admin", approvedAt: dateAgo(60) },
      { resourceType: "BackgroundCheck", retentionDays: 1825, disposition: "ANONYMIZE", legalCitation: "CJIS Security Policy 5.4", approvedBy: "Aegis Admin", approvedAt: dateAgo(60) },
      { resourceType: "CapsApplication", retentionDays: 2555, disposition: "ANONYMIZE", legalCitation: "Subsidy record retention", approvedBy: "Aegis Admin", approvedAt: dateAgo(60) },
      { resourceType: "PaymentToken", retentionDays: 2555, disposition: "DELETE", legalCitation: "SOX 7yr / PCI tokens", approvedBy: "Aegis Admin", approvedAt: dateAgo(60) },
    ],
  });

  await prisma.encryptionKey.createMany({
    data: [
      { alias: "aegis-pii-prod-2026", keyMaterialRef: "arn:aws-us-gov:kms:us-gov-west-1:000000000000:alias/aegis-pii", algorithm: "AES_256_GCM", purpose: "PII", state: "ACTIVE", createdAt: dateAgo(120), rotatedAt: dateAgo(30), nextRotationAt: daysFromNow(60) },
      { alias: "aegis-pci-prod-2026", keyMaterialRef: "arn:aws-us-gov:kms:us-gov-west-1:000000000000:alias/aegis-pci", algorithm: "AES_256_GCM", purpose: "PCI", state: "ACTIVE", createdAt: dateAgo(120), rotatedAt: dateAgo(45), nextRotationAt: daysFromNow(45) },
      { alias: "aegis-phi-prod-2026", keyMaterialRef: "arn:aws-us-gov:kms:us-gov-west-1:000000000000:alias/aegis-phi", algorithm: "AES_256_GCM", purpose: "PHI", state: "ACTIVE", createdAt: dateAgo(120), rotatedAt: dateAgo(60), nextRotationAt: daysFromNow(30) },
      { alias: "aegis-database-2025", keyMaterialRef: "arn:aws-us-gov:kms:us-gov-west-1:000000000000:alias/aegis-db", algorithm: "AES_256_GCM", purpose: "DATABASE", state: "ACTIVE", createdAt: dateAgo(400), rotatedAt: dateAgo(95), nextRotationAt: daysFromNow(-5) }, // overdue rotation — demo signal
    ],
  });

  await prisma.poam.createMany({
    data: [
      {
        poamNumber: "POAM-2026-0001",
        title: "MFA not enforced for INSPECTOR role",
        weaknessDescription: "Inspector accounts authenticate via password-only; NIST IA-2(1) requires MFA for non-public-facing accounts on Moderate baseline.",
        controlCode: "IA-2",
        severity: "HIGH",
        status: "IN_PROGRESS",
        pointOfContact: "patricia.williams@decal.example",
        identifiedAt: dateAgo(45),
        targetCloseAt: daysFromNow(30),
      },
      {
        poamNumber: "POAM-2026-0002",
        title: "Audit log retention not yet sinking to immutable storage",
        weaknessDescription: "AuditLog rows live only in app DB; FedRAMP Mod AU-9/AU-11 require WORM/Object-Lock backup with 3-yr retention.",
        controlCode: "AU-9",
        severity: "MODERATE",
        status: "OPEN",
        pointOfContact: "admin@demo.gov",
        identifiedAt: dateAgo(20),
        targetCloseAt: daysFromNow(60),
      },
      {
        poamNumber: "POAM-2026-0003",
        title: "Encryption stub in lib/compliance/encryption.ts",
        weaknessDescription: "encryptAtRest() / decryptAtRest() are base64 placeholders; SC-12/SC-13 require KMS-backed envelope encryption before any PII processing.",
        controlCode: "SC-13",
        severity: "CRITICAL",
        status: "IN_PROGRESS",
        pointOfContact: "admin@demo.gov",
        identifiedAt: dateAgo(60),
        targetCloseAt: daysFromNow(15),
      },
      {
        poamNumber: "POAM-2026-0004",
        title: "Quarterly access reviews not yet evidenced",
        weaknessDescription: "AC-2(j) / SOX 404 require documented quarterly user-access certifications; no AccessReview rows on file.",
        controlCode: "AC-2",
        severity: "MODERATE",
        status: "OPEN",
        pointOfContact: "admin@demo.gov",
        identifiedAt: dateAgo(10),
        targetCloseAt: daysFromNow(45),
      },
      {
        poamNumber: "POAM-2026-0005",
        title: "Database key rotation overdue",
        weaknessDescription: "aegis-database-2025 KMS alias is past nextRotationAt by 5 days.",
        controlCode: "SC-12",
        severity: "HIGH",
        status: "DELAYED",
        pointOfContact: "admin@demo.gov",
        identifiedAt: dateAgo(2),
        targetCloseAt: daysFromNow(7),
      },
    ],
  });

  await prisma.vendorAssessment.createMany({
    data: [
      { vendorName: "IDEMIA", service: "Livescan fingerprinting + CHRC", dataSharedCategories: "CJI,PII", attestationType: "SOC2_T2", attestationOn: dateAgo(120), attestationExpiresOn: daysFromNow(245), baaSigned: false, dpaSigned: true, riskRating: "HIGH" },
      { vendorName: "AWS GovCloud (US)", service: "Compute, storage, KMS", dataSharedCategories: "PII,PCI,PHI,CJI", attestationType: "FEDRAMP_MODERATE", attestationOn: dateAgo(200), attestationExpiresOn: daysFromNow(165), baaSigned: true, dpaSigned: true, riskRating: "LOW" },
      { vendorName: "Stripe Gov (placeholder)", service: "PCI tokenization vault", dataSharedCategories: "PCI", attestationType: "PCI_DSS_AOC", attestationOn: dateAgo(90), attestationExpiresOn: daysFromNow(275), baaSigned: false, dpaSigned: true, riskRating: "MODERATE", notes: "Vault iframe — PAN never reaches our servers." },
      { vendorName: "SendGrid", service: "Transactional email", dataSharedCategories: "PII", attestationType: "SOC2_T2", attestationOn: dateAgo(60), attestationExpiresOn: daysFromNow(305), baaSigned: false, dpaSigned: true, riskRating: "MODERATE" },
      { vendorName: "Twilio", service: "SMS + voice notifications", dataSharedCategories: "PII", attestationType: "SOC2_T2", attestationOn: dateAgo(150), attestationExpiresOn: daysFromNow(215), baaSigned: false, dpaSigned: true, riskRating: "MODERATE" },
    ],
  });

  await prisma.securityIncident.createMany({
    data: [
      {
        caseNumber: "IR-2026-0001",
        detectedAt: dateAgo(28),
        reportedAt: dateAgo(28),
        closedAt: dateAgo(20),
        severity: "CAT_4",
        category: "PHISHING",
        status: "CLOSED",
        affectedSystems: "regulator email",
        affectedRecordsCount: 0,
        classification: "INTERNAL",
        reportedToCisa: false,
        reportedToState: false,
        rootCause: "Spear-phish attempt against regulator; reported by user, no creds entered.",
        lessonsLearned: "Rolled out updated phish-awareness module; added DMARC-strict on decal.example.",
      },
      {
        caseNumber: "IR-2026-0002",
        detectedAt: dateAgo(3),
        severity: "CAT_3",
        category: "UNAUTH_ACCESS",
        status: "CONTAINED",
        affectedSystems: "Aegis applicant portal",
        affectedRecordsCount: 0,
        classification: "PII",
        reportedToCisa: false,
        reportedToState: false,
        containmentNotes: "Brute-force login attempts from a single IP; throttled at edge, account lockout policy verified.",
      },
    ],
  });

  await prisma.changeRequest.createMany({
    data: [
      {
        ticketNumber: "CHG-2026-0042",
        title: "Update CCLC licence fee tier (101-200) to $225",
        category: "CONFIG",
        scopeFinancial: true,
        scopePci: false,
        scopePii: false,
        requestedBy: "patricia.williams@decal.example",
        approvedBy: "admin@demo.gov",
        approvedAt: dateAgo(45),
        deployedBy: "ops@decal.example",
        deployedAt: dateAgo(44),
        rollbackPlan: "Revert StateConfig entry CCLC_FEE_TIER_101_200 to $200.",
        status: "DEPLOYED",
      },
      {
        ticketNumber: "CHG-2026-0061",
        title: "Add Stripe Gov tokenization vault to license-fee flow",
        category: "FEATURE",
        scopeFinancial: true,
        scopePci: true,
        scopePii: true,
        requestedBy: "admin@decal.example",
        status: "REVIEW",
      },
      {
        ticketNumber: "CHG-2026-0064",
        title: "Rotate KMS alias aegis-database-2025",
        category: "CONFIG",
        scopeFinancial: false,
        scopePci: false,
        scopePii: true,
        requestedBy: "admin@demo.gov",
        status: "DRAFT",
      },
    ],
  });

  await prisma.accessReview.createMany({
    data: [
      { periodLabel: "2026-Q1", subjectUserId: applicant.id, systemScope: "Aegis Applicant Portal", roleAtReview: "APPLICANT", reviewerEmail: "admin@demo.gov", decision: "RETAIN", decidedAt: dateAgo(40) },
      { periodLabel: "2026-Q1", subjectUserId: regulator.id, systemScope: "Aegis Regulator Console", roleAtReview: "REGULATOR", reviewerEmail: "admin@demo.gov", decision: "RETAIN", decidedAt: dateAgo(40) },
      { periodLabel: "2026-Q1", subjectUserId: inspector.id, systemScope: "Aegis Inspector Portal", roleAtReview: "INSPECTOR", reviewerEmail: "admin@demo.gov", decision: "RETAIN", decidedAt: dateAgo(40) },
    ],
  });

  console.log("  ✓ Compliance scaffolding (controls, data map, POA&M, vendors, keys, incidents, change requests)");

  // ── Phase 6: adoption, foster, referrals, protection (see seedPhase6) ──
  await seedPhase6({ passwordHash, regulator, officer2, parent, parent2 });

  console.log("\nDemo accounts (password demo1234):");
  console.log("  applicant@demo.gov  Savitri Ramdeen   provider, Region 4");
  console.log("  regulator@demo.gov  Roxanne Bacchus   CPA licensing officer, Region 4");
  console.log("  inspector@demo.gov  Trevor Alleyne    inspector, Regions 4 and 6");
  console.log("  admin@demo.gov      MHSSS Admin       administrator, all regions");
  console.log("  parent@demo.gov     Candace Lewis     parent, Region 3");
}

function yearsAgo(years: number): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - Math.floor(years));
  d.setMonth(d.getMonth() - Math.round((years - Math.floor(years)) * 12));
  return d;
}

async function wipe() {
  // Phase 6 tables (child rows cascade from AdoptionApplication)
  await prisma.adoptionApplication.deleteMany();
  await prisma.adoptionSequence.deleteMany();
  await prisma.childReferral.deleteMany();
  await prisma.protectionCase.deleteMany();
  await prisma.applicationEvent.deleteMany();
  await prisma.inspectionFinding.deleteMany();
  await prisma.inspection.deleteMany();
  await prisma.externalCheck.deleteMany();
  await prisma.license.deleteMany();
  await prisma.document.deleteMany();
  await prisma.application.deleteMany();
  await prisma.capsAttendance.deleteMany();
  await prisma.capsPayment.deleteMany();
  await prisma.capsScholarship.deleteMany();
  await prisma.capsChild.deleteMany();
  await prisma.capsApplication.deleteMany();
  await prisma.adverseActionFinding.deleteMany();
  await prisma.adverseAction.deleteMany();
  await prisma.backgroundCheckEvent.deleteMany();
  await prisma.backgroundCheck.deleteMany();
  await prisma.facility.deleteMany();
  await prisma.stateConfig.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.user.deleteMany();
  await prisma.licenceSequence.deleteMany();
  await prisma.region.deleteMany();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

// ════════════════════════════════════════════════════════════════════
//   PHASE 6 SEED BLOCK — adoption and foster applications, day/night
//   care referrals, and view-only child protection cases.
//   Every name below is invented. No real people or real cases.
// ════════════════════════════════════════════════════════════════════
async function seedPhase6(ctx: {
  passwordHash: string;
  regulator: { id: string };
  officer2: { id: string };
  parent: { id: string };
  parent2: { id: string };
}) {
  const { passwordHash, regulator, officer2, parent, parent2 } = ctx;
  const year = new Date().getFullYear();
  const officerFor = (regionId: string) => (regionId === "R4" ? regulator.id : officer2.id);
  const counters: Record<string, number> = {};
  const ref = (code: string) => {
    counters[code] = (counters[code] ?? 0) + 1;
    return `CPA-${code}-${year}-${String(counters[code]).padStart(4, "0")}`;
  };
  const familyUser = (email: string, name: string, regionId: string) =>
    prisma.user.create({ data: { email, passwordHash, name, role: "PARENT", regionId } });

  const bourne = await familyUser("devon.bourne@example.com", "Devon Bourne", "R4");
  const ramsaroop = await familyUser("natasha.ramsaroop@example.com", "Natasha Ramsaroop", "R4");
  const henry = await familyUser("joel.henry@example.com", "Joel Henry", "R6");
  const khan = await familyUser("farida.khan@example.com", "Farida Khan", "R4");
  const adams = await familyUser("leon.adams@example.com", "Leon Adams", "R10");
  const persaud = await familyUser("sharmila.persaud@example.com", "Sharmila Persaud", "R4");

  type P = { first: string; last: string; sex: "MALE" | "FEMALE"; dob: string; job: string };
  type C = { first: string; last: string; sex: "MALE" | "FEMALE"; dob: string };
  interface CaseSeed {
    user: { id: string };
    type: "ADOPTION" | "FOSTER";
    regionId: string;
    town: string;
    status: string;
    category?: string;
    marital: string;
    applicants: P[];
    children: C[];
    startedAgo: number;
    boardDefer?: boolean;
  }

  const ADOPTION_PATH = ["SUBMITTED", "SCREENING", "ASSESSMENT", "BOARD_REVIEW", "APPROVED", "COURT_PENDING", "ORDER_GRANTED", "CLOSED"];
  const DEFER_PATH = ["SUBMITTED", "SCREENING", "ASSESSMENT", "BOARD_REVIEW", "DEFERRED"];
  const FOSTER_PATH = ["SUBMITTED", "SCREENING", "ASSESSMENT", "APPROVED", "APPROVED_CARER"];

  const CASES: CaseSeed[] = [
    {
      user: parent2, type: "ADOPTION", regionId: "R4", town: "Lot 14 Grove, East Bank Demerara", status: "SCREENING", marital: "MARRIED", startedAgo: 9,
      applicants: [
        { first: "Ravi", last: "Singh", sex: "MALE", dob: "1986-03-14", job: "Accountant" },
        { first: "Anita", last: "Singh", sex: "FEMALE", dob: "1988-07-02", job: "Teacher" },
      ],
      children: [{ first: "Kaleb", last: "Benjamin", sex: "MALE", dob: "2021-05-19" }],
    },
    {
      user: bourne, type: "ADOPTION", regionId: "R4", town: "Lot 6 Republic Park, Peter's Hall", status: "BOARD_REVIEW", marital: "MARRIED", startedAgo: 70,
      applicants: [
        { first: "Devon", last: "Bourne", sex: "MALE", dob: "1981-11-30", job: "Engineer" },
        { first: "Keisha", last: "Bourne", sex: "FEMALE", dob: "1984-02-08", job: "Nurse" },
      ],
      children: [
        { first: "Aaliyah", last: "Fredericks", sex: "FEMALE", dob: "2019-09-03" },
        { first: "Jaden", last: "Fredericks", sex: "MALE", dob: "2017-01-22" },
      ],
    },
    {
      user: ramsaroop, type: "ADOPTION", regionId: "R4", town: "Lot 22 Section K, Campbellville", status: "COURT_PENDING", category: "OVERSEAS_GUYANESE", marital: "SINGLE", startedAgo: 150,
      applicants: [{ first: "Natasha", last: "Ramsaroop", sex: "FEMALE", dob: "1979-06-11", job: "Pharmacist" }],
      children: [{ first: "Shania", last: "Ramsaroop", sex: "FEMALE", dob: "2016-12-15" }],
    },
    {
      user: persaud, type: "ADOPTION", regionId: "R4", town: "Lot 3 Enmore, East Coast Demerara", status: "SUBMITTED", marital: "COMMON_LAW", startedAgo: 2,
      applicants: [
        { first: "Sharmila", last: "Persaud", sex: "FEMALE", dob: "1990-04-25", job: "Shop owner" },
        { first: "Rohan", last: "Baksh", sex: "MALE", dob: "1987-10-09", job: "Mechanic" },
      ],
      children: [{ first: "Arianna", last: "Charles", sex: "FEMALE", dob: "2022-08-01" }],
    },
    {
      user: khan, type: "FOSTER", regionId: "R4", town: "Lot 55 Mon Repos, East Coast Demerara", status: "APPROVED_CARER", marital: "WIDOWED", startedAgo: 120,
      applicants: [{ first: "Farida", last: "Khan", sex: "FEMALE", dob: "1972-01-17", job: "Retired teacher" }],
      children: [],
    },
    {
      user: parent, type: "FOSTER", regionId: "R3", town: "Lot 10 Parika, East Bank Essequibo", status: "ASSESSMENT", marital: "MARRIED", startedAgo: 25,
      applicants: [
        { first: "Candace", last: "Lewis", sex: "FEMALE", dob: "1991-05-05", job: "Bank clerk" },
        { first: "Marlon", last: "Lewis", sex: "MALE", dob: "1989-09-19", job: "Electrician" },
      ],
      children: [],
    },
    {
      user: henry, type: "ADOPTION", regionId: "R6", town: "Lot 8 Rose Hall, Corentyne", status: "ORDER_GRANTED", marital: "MARRIED", startedAgo: 300,
      applicants: [
        { first: "Joel", last: "Henry", sex: "MALE", dob: "1980-08-28", job: "Farmer" },
        { first: "Patrice", last: "Henry", sex: "FEMALE", dob: "1983-03-03", job: "Seamstress" },
      ],
      children: [{ first: "Tariq", last: "Henry", sex: "MALE", dob: "2015-04-10" }],
    },
    {
      user: adams, type: "ADOPTION", regionId: "R10", town: "Lot 41 Wismar, Linden", status: "DEFERRED", marital: "SINGLE", startedAgo: 95, boardDefer: true,
      applicants: [{ first: "Leon", last: "Adams", sex: "MALE", dob: "1975-12-01", job: "Bauxite technician" }],
      children: [{ first: "Malik", last: "Sampson", sex: "MALE", dob: "2018-02-14" }],
    },
  ];

  for (const c of CASES) {
    const path = c.type === "FOSTER" ? FOSTER_PATH : c.boardDefer ? DEFER_PATH : ADOPTION_PATH;
    const steps = path.slice(0, path.indexOf(c.status) + 1);
    const officerId = officerFor(c.regionId);
    const at = (i: number) => dateAgo(Math.max(c.startedAgo - Math.round((i * c.startedAgo) / Math.max(steps.length, 1)), 0));
    const passed = (s: string) => steps.indexOf(s) >= 0 && steps[steps.length - 1] !== s;
    const reached = (s: string) => steps.includes(s);
    const lead = c.applicants[0];

    await prisma.adoptionApplication.create({
      data: {
        reference: ref(c.type === "FOSTER" ? "FC" : "AD"),
        type: c.type,
        caseCategory: c.category ?? "LOCAL",
        regionId: c.regionId,
        status: c.status,
        maritalStatus: c.marital,
        applicantUserId: c.user.id,
        assignedOfficerId: c.status === "SUBMITTED" ? null : officerId,
        childCurrentCaregiver: c.children.length ? "Children's home" : null,
        caregiverRelationship: c.children.length ? "None" : null,
        childCurrentAddress: c.children.length ? `Children's home, Region ${c.regionId.slice(1)}` : null,
        reasonForApplication: c.type === "FOSTER" ? "To offer a safe home to a child in need" : "To give the child a permanent family",
        declarationAcceptedAt: dateAgo(c.startedAgo),
        submittedAt: dateAgo(c.startedAgo),
        decidedAt: ["APPROVED", "APPROVED_CARER", "ORDER_GRANTED", "REJECTED"].includes(c.status) ? at(steps.length - 1) : null,
        applicants: {
          create: c.applicants.map((a, i) => ({
            position: i + 1,
            firstName: a.first,
            surname: a.last,
            sex: a.sex,
            dateOfBirth: new Date(a.dob),
            occupation: a.job,
            address: c.town,
            country: "Guyana",
            telephone: "+592 000 0000", // placeholder, not a real number
            email: `${a.first}.${a.last}@example.com`.toLowerCase(),
            countryOfBirth: "Guyana",
            nationality: "Guyanese",
            relationshipToChild: c.type === "FOSTER" ? null : "None",
          })),
        },
        references: {
          create: [
            { position: 1, name: "Pastor Clive Mentore", profession: "Minister of religion", address: "Georgetown", localContact: "+592 000 0001" },
            { position: 2, name: "Dr. Alicia Narine", profession: "Medical practitioner", address: "Georgetown", localContact: "+592 000 0002" },
          ],
        },
        children: {
          create: c.children.map((k, i) => ({
            position: i + 1,
            firstName: k.first,
            surname: k.last,
            gender: k.sex,
            dateOfBirth: new Date(k.dob),
          })),
        },
        birthParents: c.children.length
          ? {
              create: [
                { parent: "MOTHER", firstName: "Unknown", lastKnownAddress: "Not known" },
                { parent: "FATHER", firstName: "Unknown", lastKnownAddress: "Not known" },
              ],
            }
          : undefined,
        medicals: {
          create: [
            { subject: "APPLICANT", doctorName: "Dr. R. Ramnauth", examinedOn: dateAgo(c.startedAgo + 10), fileName: `form-b-${lead.first.toLowerCase()}.pdf`, receivedAt: dateAgo(c.startedAgo) },
            ...(c.applicants[1]
              ? [{ subject: "SPOUSE", doctorName: "Dr. R. Ramnauth", examinedOn: dateAgo(c.startedAgo + 10), fileName: `form-b-${c.applicants[1].first.toLowerCase()}.pdf`, receivedAt: dateAgo(c.startedAgo) }]
              : []),
            ...c.children.map((k, i) => ({
              subject: "CHILD",
              childPosition: i + 1,
              doctorName: "Dr. S. Bisram",
              examinedOn: dateAgo(c.startedAgo + 5),
              fileName: `form-b-child-${i + 1}.pdf`,
              receivedAt: dateAgo(c.startedAgo),
            })),
          ],
        },
        homeStudies:
          passed("ASSESSMENT")
            ? {
                create: {
                  officerId,
                  visitDate: at(2),
                  recommendation: "RECOMMEND",
                  summary: "Home visited. Safe, clean and suitable. Applicants prepared and supported by family.",
                },
              }
            : undefined,
        boardDecisions: reached("DEFERRED")
          ? { create: { decision: "DEFER", reason: "Further information requested on household income.", meetingDate: at(4), recordedById: officerId } }
          : passed("BOARD_REVIEW")
          ? { create: { decision: "APPROVE", meetingDate: at(4), recordedById: officerId } }
          : undefined,
        courtOrders: reached("ORDER_GRANTED")
          ? { create: { court: "High Court, Berbice", orderNumber: `AO-${year}-0${c.regionId.slice(1)}7`, orderDate: at(6), recordedById: officerId } }
          : undefined,
        events: {
          create: steps.map((s, i) => ({
            eventType: i === 0 ? "SUBMITTED" : "STATUS_CHANGE",
            fromStatus: i === 0 ? null : steps[i - 1],
            toStatus: s,
            actorId: i === 0 ? c.user.id : officerId,
            createdAt: at(i),
          })),
        },
        notes:
          c.status === "BOARD_REVIEW"
            ? { create: { authorId: officerId, body: "Home study report attached to the Board pack.", createdAt: dateAgo(3) } }
            : undefined,
      },
    });
  }
  await prisma.adoptionSequence.createMany({
    data: Object.entries(counters).map(([code, v]) => ({ id: `${code}-${year}`, lastValue: v })),
  });

  // Referrals to licensed day / night care centres.
  const r4Centre = await prisma.facility.findFirst({ where: { regionId: "R4", status: "ACTIVE", licenseType: "DAY_CARE" } });
  const REFERRALS = [
    { first: "Jamal", last: "Thomas", dob: "2022-03-11", regionId: "R4", careType: "DAY_CARE", reason: "PARENT_WORKING_DAYS", source: "SCHOOL_WELFARE", status: "OPEN", ago: 2 },
    { first: "Kezia", last: "Moore", dob: "2021-10-30", regionId: "R4", careType: "NIGHT_CARE", reason: "PARENT_WORKING_NIGHTS", source: "CPA", status: "OPEN", ago: 5 },
    { first: "Daniel", last: "Ifill", dob: "2020-06-06", regionId: "R4", careType: "DAY_CARE", reason: "FAMILY_SUPPORT", source: "PROBATION", status: "PLACED", ago: 20 },
    { first: "Reshma", last: "Ali", dob: "2019-12-20", regionId: "R4", careType: "DAY_CARE", reason: "CHILD_DEVELOPMENT", source: "HEALTH", status: "CLOSED", ago: 60 },
    { first: "Omari", last: "Grant", dob: "2021-01-15", regionId: "R6", careType: "DAY_CARE", reason: "SAFETY_PLAN", source: "CPA", status: "OPEN", ago: 4 },
  ];
  for (const r of REFERRALS) {
    await prisma.childReferral.create({
      data: {
        reference: ref("RF"),
        childFirstName: r.first,
        childSurname: r.last,
        childDateOfBirth: new Date(r.dob),
        regionId: r.regionId,
        careType: r.careType,
        reasonCategory: r.reason,
        referrerSource: r.source,
        referringOfficerId: officerFor(r.regionId),
        facilityId: r.status !== "OPEN" && r4Centre ? r4Centre.id : null,
        status: r.status,
        placedAt: r.status !== "OPEN" ? dateAgo(r.ago - 3) : null,
        closedAt: r.status === "CLOSED" ? dateAgo(5) : null,
        createdAt: dateAgo(r.ago),
      },
    });
  }
  await prisma.adoptionSequence.upsert({
    where: { id: `RF-${year}` },
    create: { id: `RF-${year}`, lastValue: counters.RF },
    update: { lastValue: counters.RF },
  });

  // Child protection: fictional, view-only.
  const PROTECTION = [
    { first: "Tiana", last: "Wills", age: 7, regionId: "R4", category: "NEGLECT", source: "SCHOOL", status: "INVESTIGATING", risk: "MEDIUM", officer: "Roxanne Bacchus", ago: 6 },
    { first: "Marcus", last: "Daly", age: 11, regionId: "R4", category: "PHYSICAL", source: "HOTLINE", status: "INTAKE", risk: "HIGH", officer: "Roxanne Bacchus", ago: 1 },
    { first: "Precious", last: "Yhap", age: 4, regionId: "R4", category: "ABANDONMENT", source: "POLICE", status: "FOSTER", risk: "HIGH", officer: "Roxanne Bacchus", ago: 40 },
    { first: "Nadia", last: "Boodram", age: 13, regionId: "R4", category: "EMOTIONAL", source: "HEALTH", status: "SUPPORT", risk: "LOW", officer: "Roxanne Bacchus", ago: 28 },
    { first: "Kwame", last: "Douglas", age: 9, regionId: "R4", category: "NEGLECT", source: "COMMUNITY", status: "CLOSED", risk: "LOW", officer: "Roxanne Bacchus", ago: 90 },
    { first: "Shanice", last: "Peters", age: 6, regionId: "R6", category: "NEGLECT", source: "SCHOOL", status: "INVESTIGATING", risk: "MEDIUM", officer: "Kezia Persaud", ago: 8 },
    { first: "Andre", last: "Lall", age: 15, regionId: "R3", category: "OTHER", source: "HOTLINE", status: "SUPPORT", risk: "LOW", officer: "Kezia Persaud", ago: 33 },
    { first: "Imani", last: "Sealey", age: 2, regionId: "R10", category: "ABANDONMENT", source: "HEALTH", status: "CHILDRENS_HOME", risk: "HIGH", officer: "Kezia Persaud", ago: 55 },
  ];
  const SUMMARY: Record<string, string> = {
    INTAKE: "Report logged at intake. Officer assigned.",
    INVESTIGATING: "Home visit made. Investigation continuing with the school and family.",
    SUPPORT: "Child safe at home. Family on a support plan with regular visits.",
    FOSTER: "Child placed with an approved foster carer while the case continues.",
    CHILDRENS_HOME: "Child placed in a children's home. Family tracing under way.",
    CLOSED: "Concerns resolved. Case closed after follow-up visits.",
  };
  for (const p of PROTECTION) {
    await prisma.protectionCase.create({
      data: {
        reference: ref("CP"),
        childFirstName: p.first,
        childSurname: p.last,
        ageYears: p.age,
        regionId: p.regionId,
        category: p.category,
        source: p.source,
        status: p.status,
        riskLevel: p.risk,
        officerName: p.officer,
        summary: SUMMARY[p.status],
        reportedAt: dateAgo(p.ago),
      },
    });
  }

  console.log(`  ✓ Phase 6: ${CASES.length} adoption/foster cases, ${REFERRALS.length} referrals, ${PROTECTION.length} protection cases (fictional)`);
}
