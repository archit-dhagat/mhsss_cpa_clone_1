/**
 * Seed the demo database with realistic data spanning all 7 modules.
 *
 * Personas seeded:
 *   - applicant@demo.gov  Maria Chen      (APPLICANT, has 4 license apps + a CRC)
 *   - regulator@demo.gov  Patricia Williams (REGULATOR)
 *   - inspector@demo.gov  Michael Johnson (INSPECTOR)
 *   - admin@demo.gov      Aegis Admin     (ADMIN)
 *   - parent@demo.gov     Aisha Walker    (PARENT, on CAPS)
 *
 * Re-run with: npm run db:reset
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CONTROL_CATALOG } from "../src/lib/compliance/controls";
import { DATA_MAP } from "../src/lib/compliance/classification";

const prisma = new PrismaClient();

const PASSWORD = "demo1234";

async function main() {
  console.log("Seeding…");
  await wipe();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  // ── Tenant ──────────────────────────────────────────────────
  const tenant = await prisma.tenant.create({
    data: {
      code: "GA",
      name: "Georgia",
      agencyName: "Bright from the Start: Georgia DECAL",
      brandColor: "#0a2a4e",
    },
  });

  // Sample state config rows
  await prisma.stateConfig.createMany({
    data: [
      { tenantId: tenant.id, domain: "FEE", key: "CCLC_FEE_TIER_1_25", value: "50" },
      { tenantId: tenant.id, domain: "FEE", key: "CCLC_FEE_TIER_26_50", value: "100" },
      { tenantId: tenant.id, domain: "FEE", key: "CCLC_FEE_TIER_51_100", value: "150" },
      { tenantId: tenant.id, domain: "FEE", key: "CCLC_FEE_TIER_101_200", value: "200" },
      { tenantId: tenant.id, domain: "FEE", key: "CCLC_FEE_TIER_200PLUS", value: "250" },
      { tenantId: tenant.id, domain: "FEE", key: "FCCLH_FLAT", value: "50" },
      { tenantId: tenant.id, domain: "RATIO", key: "INFANT", value: JSON.stringify({ ratio: "1:6", maxGroup: 12 }) },
      { tenantId: tenant.id, domain: "RATIO", key: "ONE_YEAR", value: JSON.stringify({ ratio: "1:8", maxGroup: 16 }) },
      { tenantId: tenant.id, domain: "RATIO", key: "TWO_YEAR", value: JSON.stringify({ ratio: "1:10", maxGroup: 20 }) },
      { tenantId: tenant.id, domain: "RATIO", key: "THREE_YEAR", value: JSON.stringify({ ratio: "1:15", maxGroup: 30 }) },
      { tenantId: tenant.id, domain: "RATIO", key: "FOUR_YEAR", value: JSON.stringify({ ratio: "1:18", maxGroup: 36 }) },
      { tenantId: tenant.id, domain: "RATIO", key: "FIVE_YEAR", value: JSON.stringify({ ratio: "1:20", maxGroup: 40 }) },
      { tenantId: tenant.id, domain: "INCOME_THRESHOLD", key: "CAPS_SMI_PCT_CAP", value: "85" },
      { tenantId: tenant.id, domain: "INCOME_THRESHOLD", key: "CAPS_ACTIVITY_HRS_PER_WEEK", value: "24" },
      { tenantId: tenant.id, domain: "QR_THRESHOLD", key: "ONE_STAR_MIN", value: "15" },
      { tenantId: tenant.id, domain: "QR_THRESHOLD", key: "TWO_STAR_MIN", value: "25" },
      { tenantId: tenant.id, domain: "QR_THRESHOLD", key: "THREE_STAR_MIN", value: "36" },
      { tenantId: tenant.id, domain: "QR_THRESHOLD", key: "ERS_MIN_PASSING", value: "3.0" },
    ],
  });

  // ── Users ──────────────────────────────────────────────────
  const applicant = await prisma.user.create({
    data: { email: "applicant@demo.gov", passwordHash, name: "Maria Chen", role: "APPLICANT" },
  });
  const applicant2 = await prisma.user.create({
    data: { email: "linda.parker@example.com", passwordHash, name: "Linda Parker", role: "APPLICANT" },
  });
  const applicant3 = await prisma.user.create({
    data: { email: "david.osei@example.com", passwordHash, name: "David Osei", role: "APPLICANT" },
  });
  const applicant4 = await prisma.user.create({
    data: { email: "jamie.rivera@example.com", passwordHash, name: "Jamie Rivera", role: "APPLICANT" },
  });
  const regulator = await prisma.user.create({
    data: { email: "regulator@demo.gov", passwordHash, name: "Patricia Williams", role: "REGULATOR" },
  });
  const inspector = await prisma.user.create({
    data: { email: "inspector@demo.gov", passwordHash, name: "Michael Johnson", role: "INSPECTOR" },
  });
  await prisma.user.create({
    data: { email: "admin@demo.gov", passwordHash, name: "Aegis Admin", role: "ADMIN" },
  });
  const parent = await prisma.user.create({
    data: { email: "parent@demo.gov", passwordHash, name: "Aisha Walker", role: "PARENT" },
  });
  const parent2 = await prisma.user.create({
    data: { email: "robert.kim@example.com", passwordHash, name: "Robert Kim", role: "PARENT" },
  });

  console.log("  ✓ Users (9)");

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

  // ── Applications across the lifecycle ──────────────────────────────
  // App 1: DRAFT
  await prisma.application.create({
    data: {
      applicantId: applicant.id,
      licenseType: "FCCLH",
      status: "DRAFT",
      centerName: "Chen Family Daycare",
      addressLine1: "1842 Peachtree Avenue",
      city: "Atlanta", state: "GA", zip: "30309", county: "Fulton",
      ownershipType: "INDIVIDUAL",
      proposedCapacity: 6,
      proposedAges: "Infant, Toddler, Preschool",
      hoursOfOperation: "7:00 AM – 6:00 PM",
      daysOfOperation: "Monday – Friday",
      contactPhone: "(404) 555-0101",
      contactEmail: "maria@chenfamilydaycare.example",
      events: { create: [{ eventType: "STATUS_CHANGE", toStatus: "DRAFT", actorId: applicant.id, note: "Application started", createdAt: dateAgo(1) }] },
    },
  });

  // App 2: SUBMITTED
  await prisma.application.create({
    data: {
      applicantId: applicant.id,
      licenseType: "FCCLH",
      status: "SUBMITTED",
      submittedAt: dateAgo(0, 6),
      centerName: "Sunshine Family Home",
      addressLine1: "423 Oak Street",
      city: "Marietta", state: "GA", zip: "30060", county: "Cobb",
      ownershipType: "INDIVIDUAL",
      proposedCapacity: 6,
      proposedAges: "Toddler, Preschool",
      hoursOfOperation: "6:30 AM – 6:00 PM",
      daysOfOperation: "Monday – Friday",
      contactPhone: "(770) 555-0102",
      contactEmail: "sunshine@example.com",
      documents: {
        create: [
          { kind: "IDENTITY_AFFIDAVIT", fileName: "lawful_presence_affidavit.pdf", sizeBytes: 184320, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "OWNERSHIP_PROOF", fileName: "lease_agreement_signed.pdf", sizeBytes: 422960, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "LOM_CERTIFICATE", fileName: "lom_certificate_2026.pdf", sizeBytes: 95300, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "DIRECTOR_TRAINING", fileName: "ten_hour_pre_service_training.pdf", sizeBytes: 312800, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "CPR_FIRST_AID", fileName: "cpr_first_aid_pediatric.pdf", sizeBytes: 88400, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "EMPLOYMENT_HISTORY", fileName: "ten_year_employment_history.pdf", sizeBytes: 128500, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "BACKGROUND_CHECK", fileName: "crc_satisfactory_determination.pdf", sizeBytes: 78200, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "OPERATIONAL_PLAN", fileName: "operational_plan.pdf", sizeBytes: 198100, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "ZONING_LETTER", fileName: "zoning_approval_cobb_county.pdf", sizeBytes: 65300, status: "PENDING", uploadedAt: dateAgo(1) },
          { kind: "HEALTH_DEPT_LETTER", fileName: "health_dept_water_septic_approval.pdf", sizeBytes: 110200, status: "PENDING", uploadedAt: dateAgo(1) },
        ],
      },
      events: {
        create: [
          { eventType: "STATUS_CHANGE", toStatus: "DRAFT", actorId: applicant.id, createdAt: dateAgo(2) },
          { eventType: "DOC_UPLOAD", actorId: applicant.id, note: "Uploaded 10 documents", createdAt: dateAgo(1) },
          { eventType: "STATUS_CHANGE", fromStatus: "DRAFT", toStatus: "SUBMITTED", actorId: applicant.id, note: "Application submitted", createdAt: dateAgo(0, 6) },
        ],
      },
    },
  });

  // App 3: UNDER_REVIEW
  await prisma.application.create({
    data: {
      applicantId: applicant2.id,
      licenseType: "CCLC",
      status: "UNDER_REVIEW",
      submittedAt: dateAgo(3),
      reviewerId: regulator.id,
      centerName: "Bright Beginnings Learning Center",
      addressLine1: "2200 Lenox Road NE",
      city: "Atlanta", state: "GA", zip: "30319", county: "Fulton",
      ownershipType: "LLC",
      proposedCapacity: 75,
      proposedAges: "Infant, Toddler, Preschool, Pre-K",
      hoursOfOperation: "6:00 AM – 6:30 PM",
      daysOfOperation: "Monday – Friday",
      contactPhone: "(404) 555-0123",
      contactEmail: "info@brightbeginnings.example",
      documents: {
        create: [
          { kind: "IDENTITY_AFFIDAVIT", fileName: "affidavit_lparker.pdf", sizeBytes: 192000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "CORPORATE_DOCS", fileName: "articles_of_organization_LLC.pdf", sizeBytes: 245000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "OWNERSHIP_PROOF", fileName: "commercial_lease.pdf", sizeBytes: 612000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "LOM_CERTIFICATE", fileName: "LOM_Parker.pdf", sizeBytes: 92000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "DIRECTOR_TRAINING", fileName: "40_hour_director_cert.pdf", sizeBytes: 410000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "CPR_FIRST_AID", fileName: "cpr_pediatric.pdf", sizeBytes: 87000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "CREDENTIALS", fileName: "bachelors_early_childhood.pdf", sizeBytes: 156000, status: "PENDING", uploadedAt: dateAgo(4) },
          { kind: "EMPLOYMENT_HISTORY", fileName: "10yr_history.pdf", sizeBytes: 134000, status: "PENDING", uploadedAt: dateAgo(4) },
          { kind: "BACKGROUND_CHECK", fileName: "comprehensive_crc.pdf", sizeBytes: 78000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "FLOOR_PLAN", fileName: "floor_plan_brightbeginnings.pdf", sizeBytes: 1240000, status: "PENDING", uploadedAt: dateAgo(4) },
          { kind: "SITE_PLAN", fileName: "site_plan.pdf", sizeBytes: 980000, status: "PENDING", uploadedAt: dateAgo(4) },
          { kind: "OPERATIONAL_PLAN", fileName: "operational_plan_75cap.pdf", sizeBytes: 320000, status: "PENDING", uploadedAt: dateAgo(4) },
          { kind: "ZONING_LETTER", fileName: "zoning_fulton_co.pdf", sizeBytes: 64000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "FIRE_CO", fileName: "fire_certificate_of_occupancy.pdf", sizeBytes: 110000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "BUILDING_CO", fileName: "building_co.pdf", sizeBytes: 102000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
          { kind: "HEALTH_DEPT_LETTER", fileName: "health_dept_letter.pdf", sizeBytes: 89000, status: "ACCEPTED", uploadedAt: dateAgo(4) },
        ],
      },
      events: {
        create: [
          { eventType: "STATUS_CHANGE", toStatus: "DRAFT", actorId: applicant2.id, createdAt: dateAgo(5) },
          { eventType: "DOC_UPLOAD", actorId: applicant2.id, note: "Uploaded application packet", createdAt: dateAgo(4) },
          { eventType: "STATUS_CHANGE", fromStatus: "DRAFT", toStatus: "SUBMITTED", actorId: applicant2.id, createdAt: dateAgo(3) },
          { eventType: "STATUS_CHANGE", fromStatus: "SUBMITTED", toStatus: "UNDER_REVIEW", actorId: regulator.id, note: "Started review", createdAt: dateAgo(2) },
          { eventType: "DOC_REVIEW", actorId: regulator.id, note: "Accepted: 11 of 16 documents", createdAt: dateAgo(1) },
        ],
      },
    },
  });

  // App 4: DOCS_REQUESTED
  await prisma.application.create({
    data: {
      applicantId: applicant3.id,
      licenseType: "FCCLH",
      status: "DOCS_REQUESTED",
      submittedAt: dateAgo(6),
      reviewerId: regulator.id,
      reviewerNotes: "Floor plan unclear; CPR card expired. Please correct and resubmit.",
      centerName: "Little Stars Family Home",
      addressLine1: "98 Cherry Lane",
      city: "Decatur", state: "GA", zip: "30030", county: "DeKalb",
      ownershipType: "INDIVIDUAL",
      proposedCapacity: 6,
      proposedAges: "Infant, Toddler",
      hoursOfOperation: "7:00 AM – 5:30 PM",
      daysOfOperation: "Monday – Friday",
      contactPhone: "(404) 555-0144",
      contactEmail: "littlestars@example.com",
      documents: {
        create: [
          { kind: "IDENTITY_AFFIDAVIT", fileName: "affidavit_dosei.pdf", sizeBytes: 188000, status: "ACCEPTED", uploadedAt: dateAgo(7) },
          { kind: "OWNERSHIP_PROOF", fileName: "deed_decatur_home.pdf", sizeBytes: 220000, status: "ACCEPTED", uploadedAt: dateAgo(7) },
          { kind: "LOM_CERTIFICATE", fileName: "lom_cert.pdf", sizeBytes: 82000, status: "ACCEPTED", uploadedAt: dateAgo(7) },
          { kind: "DIRECTOR_TRAINING", fileName: "five_areas_pre_service.pdf", sizeBytes: 298000, status: "ACCEPTED", uploadedAt: dateAgo(7) },
          { kind: "CPR_FIRST_AID", fileName: "cpr_card_expired.pdf", sizeBytes: 72000, status: "REJECTED", reviewerNote: "CPR/First Aid certificate expired August 2025. Please obtain a current pediatric-specific certification.", uploadedAt: dateAgo(7) },
          { kind: "BACKGROUND_CHECK", fileName: "crc_letter.pdf", sizeBytes: 76000, status: "ACCEPTED", uploadedAt: dateAgo(7) },
          { kind: "OPERATIONAL_PLAN", fileName: "operational_plan_unclear.pdf", sizeBytes: 88000, status: "REJECTED", reviewerNote: "Operational plan does not include emergency evacuation procedures or transportation policy.", uploadedAt: dateAgo(7) },
          { kind: "ZONING_LETTER", fileName: "zoning_dekalb.pdf", sizeBytes: 58000, status: "ACCEPTED", uploadedAt: dateAgo(7) },
          { kind: "HEALTH_DEPT_LETTER", fileName: "water_sewer_bill.pdf", sizeBytes: 92000, status: "ACCEPTED", uploadedAt: dateAgo(7) },
        ],
      },
      events: {
        create: [
          { eventType: "STATUS_CHANGE", toStatus: "DRAFT", actorId: applicant3.id, createdAt: dateAgo(8) },
          { eventType: "STATUS_CHANGE", fromStatus: "DRAFT", toStatus: "SUBMITTED", actorId: applicant3.id, createdAt: dateAgo(6) },
          { eventType: "STATUS_CHANGE", fromStatus: "SUBMITTED", toStatus: "UNDER_REVIEW", actorId: regulator.id, createdAt: dateAgo(5) },
          { eventType: "DOC_REVIEW", actorId: regulator.id, note: "Rejected: CPR/First Aid (expired), Operational Plan (incomplete)", createdAt: dateAgo(2) },
          { eventType: "STATUS_CHANGE", fromStatus: "UNDER_REVIEW", toStatus: "DOCS_REQUESTED", actorId: regulator.id, note: "Floor plan unclear; CPR card expired. Please correct and resubmit.", createdAt: dateAgo(2) },
        ],
      },
    },
  });

  // App 5: APPROVED
  await prisma.application.create({
    data: {
      applicantId: applicant4.id,
      licenseType: "FCCLH",
      status: "APPROVED",
      submittedAt: dateAgo(14),
      decidedAt: dateAgo(2),
      reviewerId: regulator.id,
      centerName: "Rivera Family Childcare",
      addressLine1: "551 Magnolia Drive",
      city: "Savannah", state: "GA", zip: "31401", county: "Chatham",
      ownershipType: "INDIVIDUAL",
      proposedCapacity: 6,
      proposedAges: "Toddler, Preschool",
      hoursOfOperation: "6:30 AM – 5:30 PM",
      daysOfOperation: "Monday – Friday",
      contactPhone: "(912) 555-0167",
      contactEmail: "jamie.rivera@example.com",
      documents: { create: allDocsAccepted("FCCLH", dateAgo(13)) },
      events: {
        create: [
          { eventType: "STATUS_CHANGE", toStatus: "DRAFT", actorId: applicant4.id, createdAt: dateAgo(20) },
          { eventType: "DOC_UPLOAD", actorId: applicant4.id, note: "Uploaded full document packet", createdAt: dateAgo(15) },
          { eventType: "STATUS_CHANGE", fromStatus: "DRAFT", toStatus: "SUBMITTED", actorId: applicant4.id, createdAt: dateAgo(14) },
          { eventType: "STATUS_CHANGE", fromStatus: "SUBMITTED", toStatus: "UNDER_REVIEW", actorId: regulator.id, createdAt: dateAgo(10) },
          { eventType: "DOC_REVIEW", actorId: regulator.id, note: "All documents accepted", createdAt: dateAgo(3) },
          { eventType: "STATUS_CHANGE", fromStatus: "UNDER_REVIEW", toStatus: "APPROVED", actorId: regulator.id, note: "All documents in order — proceed to inspection", createdAt: dateAgo(2) },
        ],
      },
    },
  });

  // App 6: INSPECTION_SCHEDULED
  const app6 = await prisma.application.create({
    data: {
      applicantId: applicant.id,
      licenseType: "CCLC",
      status: "INSPECTION_SCHEDULED",
      submittedAt: dateAgo(28),
      decidedAt: dateAgo(7),
      reviewerId: regulator.id,
      centerName: "Tiny Tots Academy",
      addressLine1: "411 Howell Mill Road",
      city: "Atlanta", state: "GA", zip: "30318", county: "Fulton",
      ownershipType: "CORPORATION",
      proposedCapacity: 50,
      proposedAges: "Infant, Toddler, Preschool",
      hoursOfOperation: "6:30 AM – 6:00 PM",
      daysOfOperation: "Monday – Friday",
      contactPhone: "(404) 555-0188",
      contactEmail: "info@tinytotsacademy.example",
      documents: { create: allDocsAccepted("CCLC", dateAgo(27)) },
      events: {
        create: [
          { eventType: "STATUS_CHANGE", toStatus: "DRAFT", actorId: applicant.id, createdAt: dateAgo(35) },
          { eventType: "STATUS_CHANGE", fromStatus: "DRAFT", toStatus: "SUBMITTED", actorId: applicant.id, createdAt: dateAgo(28) },
          { eventType: "STATUS_CHANGE", fromStatus: "SUBMITTED", toStatus: "UNDER_REVIEW", actorId: regulator.id, createdAt: dateAgo(20) },
          { eventType: "DOC_REVIEW", actorId: regulator.id, note: "All documents accepted", createdAt: dateAgo(10) },
          { eventType: "STATUS_CHANGE", fromStatus: "UNDER_REVIEW", toStatus: "APPROVED", actorId: regulator.id, createdAt: dateAgo(7) },
          { eventType: "INSPECTION_SCHEDULED", fromStatus: "APPROVED", toStatus: "INSPECTION_SCHEDULED", actorId: regulator.id, note: "Scheduled for next Tuesday 10:00 AM", createdAt: dateAgo(5) },
          { eventType: "STATUS_CHANGE", fromStatus: "APPROVED", toStatus: "INSPECTION_SCHEDULED", actorId: regulator.id, createdAt: dateAgo(5) },
        ],
      },
    },
  });
  await prisma.inspection.create({
    data: { applicationId: app6.id, inspectorId: inspector.id, scheduledFor: daysFromNow(3, 0) },
  });

  // App 7: INSPECTION_COMPLETE
  const app7 = await prisma.application.create({
    data: {
      applicantId: applicant2.id,
      licenseType: "CCLC",
      status: "INSPECTION_COMPLETE",
      submittedAt: dateAgo(45),
      decidedAt: dateAgo(15),
      reviewerId: regulator.id,
      centerName: "Discovery Kids Center",
      addressLine1: "780 Roswell Road",
      city: "Atlanta", state: "GA", zip: "30342", county: "Fulton",
      ownershipType: "LLC",
      proposedCapacity: 100,
      proposedAges: "Infant, Toddler, Preschool, School-Age",
      hoursOfOperation: "6:00 AM – 7:00 PM",
      daysOfOperation: "Monday – Friday",
      contactPhone: "(404) 555-0199",
      contactEmail: "info@discoverykids.example",
      documents: { create: allDocsAccepted("CCLC", dateAgo(44)) },
      events: {
        create: [
          { eventType: "STATUS_CHANGE", toStatus: "SUBMITTED", actorId: applicant2.id, createdAt: dateAgo(45) },
          { eventType: "STATUS_CHANGE", fromStatus: "SUBMITTED", toStatus: "UNDER_REVIEW", actorId: regulator.id, createdAt: dateAgo(40) },
          { eventType: "STATUS_CHANGE", fromStatus: "UNDER_REVIEW", toStatus: "APPROVED", actorId: regulator.id, createdAt: dateAgo(20) },
          { eventType: "INSPECTION_SCHEDULED", actorId: regulator.id, createdAt: dateAgo(15) },
          { eventType: "STATUS_CHANGE", fromStatus: "APPROVED", toStatus: "INSPECTION_SCHEDULED", actorId: regulator.id, createdAt: dateAgo(15) },
          { eventType: "INSPECTION_COMPLETED", actorId: inspector.id, note: "Passed — facility meets all requirements", createdAt: dateAgo(2) },
          { eventType: "STATUS_CHANGE", fromStatus: "INSPECTION_SCHEDULED", toStatus: "INSPECTION_COMPLETE", actorId: inspector.id, createdAt: dateAgo(2) },
        ],
      },
    },
  });
  await prisma.inspection.create({
    data: {
      applicationId: app7.id,
      inspectorId: inspector.id,
      scheduledFor: dateAgo(2, 6),
      completedAt: dateAgo(2),
      outcome: "PASSED",
      notes: "Facility meets all licensing requirements. Excellent organization and documentation.",
    },
  });

  console.log("  ✓ Pre-license applications (7)");

  // ── Issued licenses + facilities ────────────────────────────────────
  const issuedApps = [
    {
      applicantId: applicant.id, owner: "Maria Chen",
      centerName: "Acorn Early Learning",
      type: "FCCLH" as const, capacity: 6,
      city: "Decatur", county: "DeKalb", zip: "30030",
      addr: "2210 Westchester Drive", issuedAgo: 30, feePaid: true,
      starLevel: 2, acceptsCaps: true,
    },
    {
      applicantId: applicant2.id, owner: "Linda Parker",
      centerName: "Bright Horizons Learning Center",
      type: "CCLC" as const, capacity: 80,
      city: "Alpharetta", county: "Fulton", zip: "30022",
      addr: "5500 Windward Parkway", issuedAgo: 90, feePaid: true,
      starLevel: 3, acceptsCaps: true,
    },
    {
      applicantId: applicant3.id, owner: "David Osei",
      centerName: "Osei Family Daycare",
      type: "FCCLH" as const, capacity: 6,
      city: "Roswell", county: "Fulton", zip: "30075",
      addr: "1010 Holcomb Bridge Road", issuedAgo: 5, feePaid: false,
      starLevel: null, acceptsCaps: false,
    },
    {
      applicantId: applicant4.id, owner: "Jamie Rivera",
      centerName: "Hillside Children's Center",
      type: "CCLC" as const, capacity: 35,
      city: "Athens", county: "Clarke", zip: "30605",
      addr: "320 Prince Avenue", issuedAgo: 180, feePaid: true,
      starLevel: 1, acceptsCaps: true,
    },
    {
      applicantId: applicant.id, owner: "Maria Chen",
      centerName: "Magnolia Pre-K Academy",
      type: "CCLC" as const, capacity: 60,
      city: "Macon", county: "Bibb", zip: "31201",
      addr: "210 Cherry Street", issuedAgo: 365, feePaid: true,
      starLevel: 3, acceptsCaps: true,
    },
  ];

  const issuedFacilities: { facility: any; type: "CCLC" | "FCCLH"; starLevel: number | null }[] = [];

  for (const ia of issuedApps) {
    const facility = await prisma.facility.create({
      data: {
        name: ia.centerName,
        licenseType: ia.type,
        addressLine1: ia.addr,
        city: ia.city, state: "GA", zip: ia.zip, county: ia.county,
        capacity: ia.capacity,
        ages: ia.type === "CCLC" ? "Infant, Toddler, Preschool, Pre-K" : "Toddler, Preschool",
        phone: "(404) 555-0" + Math.floor(100 + Math.random() * 900),
        email: ia.centerName.toLowerCase().replace(/[^a-z]/g, "") + "@example.com",
        status: "ACTIVE",
        ownerId: ia.applicantId,
        qrStarLevel: ia.starLevel,
        qrLastRatedAt: ia.starLevel ? dateAgo(60) : null,
        acceptsCaps: ia.acceptsCaps,
      },
    });

    const fee = calcFee(ia.type, ia.capacity);
    const issuedAt = dateAgo(ia.issuedAgo);
    const expiresAt = new Date(issuedAt);
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    const app = await prisma.application.create({
      data: {
        applicantId: ia.applicantId,
        facilityId: facility.id,
        licenseType: ia.type,
        status: "LICENSE_ISSUED",
        submittedAt: dateAgo(ia.issuedAgo + 60),
        decidedAt: issuedAt,
        feeAmount: fee,
        feePaidAt: ia.feePaid ? dateAgo(ia.issuedAgo - 5) : null,
        reviewerId: regulator.id,
        centerName: ia.centerName,
        addressLine1: ia.addr,
        city: ia.city, state: "GA", zip: ia.zip, county: ia.county,
        ownershipType: ia.type === "CCLC" ? "LLC" : "INDIVIDUAL",
        proposedCapacity: ia.capacity,
        proposedAges: ia.type === "CCLC" ? "Infant through Pre-K" : "Toddler, Preschool",
        contactPhone: facility.phone,
        contactEmail: facility.email,
        documents: { create: allDocsAccepted(ia.type, dateAgo(ia.issuedAgo + 50)) },
        events: {
          create: [
            { eventType: "STATUS_CHANGE", toStatus: "SUBMITTED", actorId: ia.applicantId, createdAt: dateAgo(ia.issuedAgo + 60) },
            { eventType: "STATUS_CHANGE", fromStatus: "SUBMITTED", toStatus: "UNDER_REVIEW", actorId: regulator.id, createdAt: dateAgo(ia.issuedAgo + 50) },
            { eventType: "STATUS_CHANGE", fromStatus: "UNDER_REVIEW", toStatus: "APPROVED", actorId: regulator.id, createdAt: dateAgo(ia.issuedAgo + 30) },
            { eventType: "STATUS_CHANGE", fromStatus: "APPROVED", toStatus: "INSPECTION_SCHEDULED", actorId: regulator.id, createdAt: dateAgo(ia.issuedAgo + 20) },
            { eventType: "INSPECTION_COMPLETED", actorId: inspector.id, note: "Passed — clean inspection", createdAt: dateAgo(ia.issuedAgo + 5) },
            { eventType: "STATUS_CHANGE", fromStatus: "INSPECTION_SCHEDULED", toStatus: "INSPECTION_COMPLETE", actorId: inspector.id, createdAt: dateAgo(ia.issuedAgo + 5) },
            { eventType: "LICENSE_ISSUED", fromStatus: "INSPECTION_COMPLETE", toStatus: "LICENSE_ISSUED", actorId: regulator.id, note: "License issued", createdAt: issuedAt },
            { eventType: "STATUS_CHANGE", fromStatus: "INSPECTION_COMPLETE", toStatus: "LICENSE_ISSUED", actorId: regulator.id, createdAt: issuedAt },
            ...(ia.feePaid
              ? [{ eventType: "NOTE", actorId: ia.applicantId, note: `License fee paid ($${fee.toFixed(2)})`, createdAt: dateAgo(ia.issuedAgo - 5) }]
              : []),
          ],
        },
      },
    });

    await prisma.license.create({
      data: {
        facilityId: facility.id,
        applicationId: app.id,
        licenseNumber: `${ia.type}-${100000 + Math.floor(Math.random() * 900000)}`,
        licenseType: ia.type,
        capacity: ia.capacity,
        issuedAt,
        expiresAt,
        feeAmount: fee,
        feePaidAt: ia.feePaid ? dateAgo(ia.issuedAgo - 5) : null,
        status: "ACTIVE",
      },
    });

    await prisma.inspection.create({
      data: {
        applicationId: app.id,
        inspectorId: inspector.id,
        scheduledFor: dateAgo(ia.issuedAgo + 6),
        completedAt: dateAgo(ia.issuedAgo + 5),
        outcome: "PASSED",
        notes: "Facility meets all licensing requirements.",
      },
    });

    issuedFacilities.push({ facility, type: ia.type, starLevel: ia.starLevel });
  }

  console.log("  ✓ Issued licenses (5)");

  // ── Quality Rated portfolios ────────────────────────────────────────
  for (const f of issuedFacilities) {
    if (f.starLevel == null) continue;
    const score = f.starLevel === 3 ? 38 + Math.floor(Math.random() * 5) : f.starLevel === 2 ? 28 + Math.floor(Math.random() * 6) : 18 + Math.floor(Math.random() * 6);
    await prisma.qualityPortfolio.create({
      data: {
        facilityId: f.facility.id,
        status: "RATED",
        submittedAt: dateAgo(120),
        ratedAt: dateAgo(60),
        expiresAt: daysFromNow(3 * 365 - 60),
        starLevel: f.starLevel,
        totalScore: score,
        s1QualScore: Math.min(9, Math.max(3, Math.round(score / 5) + 1)),
        s2HealthScore: Math.min(9, Math.max(3, Math.round(score / 5))),
        s3FamilyScore: Math.min(9, Math.max(3, Math.round(score / 5))),
        s4TeachScore: Math.min(9, Math.max(3, Math.round(score / 5))),
        s5RatiosScore: Math.min(9, Math.max(3, Math.round(score / 5))),
        ersTool: f.type === "CCLC" ? "ECERS-3" : "FCCERS-R",
        ersAvgScore: f.starLevel === 3 ? 5.4 : f.starLevel === 2 ? 4.6 : 3.5,
        ersObservedAt: dateAgo(75),
      },
    });
  }
  // Plus one in-progress portfolio
  await prisma.qualityPortfolio.create({
    data: {
      facilityId: issuedFacilities[2].facility.id, // Osei Family Daycare
      status: "OBSERVATION_SCHEDULED",
      submittedAt: dateAgo(20),
    },
  });

  console.log("  ✓ Quality Rated portfolios");

  // ── Pre-K sites + classes ──────────────────────────────────────────
  // Magnolia Pre-K Academy & Bright Horizons → Pre-K sites
  const prekFacility1 = issuedFacilities.find((f) => f.facility.name === "Magnolia Pre-K Academy")!;
  const prekFacility2 = issuedFacilities.find((f) => f.facility.name === "Bright Horizons Learning Center")!;

  const site1 = await prisma.preKSite.create({
    data: {
      facilityId: prekFacility1.facility.id,
      siteName: "Magnolia Pre-K — Macon Site",
      status: "ACTIVE",
      classCount: 3,
      perPupilGrant: 7800,
    },
  });
  await prisma.preKClass.createMany({
    data: [
      { siteId: site1.id, className: "Sunflower Class", enrollment: 20, leadTeacher: "Ms. Patricia Lee", assistantTeacher: "Mr. Carlos Mendez", scheduleNote: "M-F 8:00 AM – 2:30 PM" },
      { siteId: site1.id, className: "Hummingbird Class", enrollment: 19, leadTeacher: "Ms. Tanya Fields", assistantTeacher: "Ms. Brianna Wells", scheduleNote: "M-F 8:00 AM – 2:30 PM" },
      { siteId: site1.id, className: "Magnolia Class", enrollment: 18, leadTeacher: "Mr. Joseph Tate", assistantTeacher: "Ms. Diane Ortiz", scheduleNote: "M-F 8:00 AM – 2:30 PM" },
    ],
  });

  const site2 = await prisma.preKSite.create({
    data: {
      facilityId: prekFacility2.facility.id,
      siteName: "Bright Horizons Pre-K — Alpharetta",
      status: "ACTIVE",
      classCount: 2,
      perPupilGrant: 7800,
    },
  });
  await prisma.preKClass.createMany({
    data: [
      { siteId: site2.id, className: "Bluebird Class", enrollment: 20, leadTeacher: "Ms. Rachel Singh", assistantTeacher: "Mr. Andre Peters", scheduleNote: "M-F 8:30 AM – 3:00 PM" },
      { siteId: site2.id, className: "Cardinal Class", enrollment: 17, leadTeacher: "Mr. Devin Holmes", assistantTeacher: "Ms. Naomi Scott", scheduleNote: "M-F 8:30 AM – 3:00 PM" },
    ],
  });

  // One probation site (demo)
  const probSite = await prisma.preKSite.create({
    data: {
      facilityId: issuedFacilities[3].facility.id, // Hillside
      siteName: "Hillside Pre-K — Athens",
      status: "PROBATION",
      classCount: 1,
      perPupilGrant: 7500,
    },
  });
  await prisma.preKClass.create({
    data: { siteId: probSite.id, className: "Hillside A", enrollment: 14, leadTeacher: "Ms. Karen Bell", assistantTeacher: "(vacancy)", scheduleNote: "M-F 8:30 AM – 3:00 PM" },
  });

  console.log("  ✓ Pre-K sites + classes");

  // ════════════════════════════════════════════════════════════════════
  //   NIEER READINESS — seed evidence for B1..B10
  //   Three deliberate score targets to make the demo land:
  //     - Magnolia Pre-K Academy        → 10/10
  //     - Bright Horizons Pre-K         →  8/10  (B6 partial, B10 partial)
  //     - Hillside Pre-K                →  6/10  (B5/B6/B10 NOT_MET)
  // ════════════════════════════════════════════════════════════════════

  // Benchmark catalog (descriptions are kept in sync with lib/nieer.ts)
  await prisma.nieerBenchmark.createMany({
    data: [
      { code: "B1_ELDS", name: "Early Learning & Development Standards", category: "STANDARDS", shortLabel: "Standards", description: "Comprehensive, age-appropriate ELDS aligned birth → 3rd grade.", rubricJson: JSON.stringify({ threshold: "comprehensive+training" }) },
      { code: "B2_CURRICULUM", name: "Curriculum Supports", category: "SUPPORTS", shortLabel: "Curriculum", description: "Approved curricula + training + ongoing TA.", rubricJson: JSON.stringify({ minApproved: 2, requireTa: true }) },
      { code: "B3_TEACHER_BA", name: "Lead Teacher Degree", category: "STAFF", shortLabel: "BA", description: "All lead teachers hold a BA or higher.", rubricJson: JSON.stringify({ verifiedBaPct: 1.0 }) },
      { code: "B4_TEACHER_SPECIALIZED", name: "Teacher Specialized Training", category: "STAFF", shortLabel: "ECE", description: "Lead teachers specialized in ECE or related.", rubricJson: JSON.stringify({ specializedPct: 1.0 }) },
      { code: "B5_ASSISTANT_CDA", name: "Assistant Teacher Degree", category: "STAFF", shortLabel: "CDA", description: "All assistants hold CDA or equivalent.", rubricJson: JSON.stringify({ cdaPct: 1.0 }) },
      { code: "B6_PD", name: "Staff Professional Development", category: "STAFF", shortLabel: "PD", description: "15+ in-service hrs/yr + PD plan + coaching for all staff.", rubricJson: JSON.stringify({ minHours: 15, requirePlan: true, requireCoaching: true }) },
      { code: "B7_CLASS_SIZE", name: "Maximum Class Size", category: "STRUCTURE", shortLabel: "Class ≤20", description: "Every class ≤20 children.", rubricJson: JSON.stringify({ maxClassSize: 20 }) },
      { code: "B8_RATIO", name: "Staff-Child Ratio", category: "STRUCTURE", shortLabel: "Ratio 1:10", description: "Every class operates at 1:10 or better.", rubricJson: JSON.stringify({ maxRatio: 10 }) },
      { code: "B9_SCREENING", name: "Screening & Referral", category: "SUPPORTS", shortLabel: "Screen+Refer", description: "Vision + hearing + developmental + referral follow-through.", rubricJson: JSON.stringify({ requireTypes: ["VISION", "HEARING", "DEVELOPMENTAL"] }) },
      { code: "B10_CQI", name: "Continuous Quality Improvement", category: "SUPPORTS", shortLabel: "CQI", description: "Annual classroom observations + improvement plans.", rubricJson: JSON.stringify({ annualObservation: true, improvementPlanLink: true }) },
    ],
  });

  // State-level policy context: ELDS comprehensive + training + curriculum TA
  await prisma.stateConfig.createMany({
    data: [
      { tenantId: tenant.id, domain: "NIEER", key: "ELDS_COMPREHENSIVE", value: "true" },
      { tenantId: tenant.id, domain: "NIEER", key: "ELDS_TRAINING", value: "true" },
      { tenantId: tenant.id, domain: "NIEER", key: "CURRICULUM_TA", value: "true" },
    ],
  });

  // Learning standards — 8 domains × 3 age bands = enough to satisfy B1
  const domains = ["LANGUAGE", "LITERACY", "MATH", "SCIENCE", "SOCEMO", "PHYSICAL", "ARTS", "APPROACHES_TO_LEARNING"];
  const ageBands = ["TODDLER", "PRESCHOOL_3", "PRE_K_4"];
  await prisma.learningStandard.createMany({
    data: domains.flatMap((d, di) =>
      ageBands.map((b, bi) => ({
        tenantId: tenant.id,
        domain: d,
        ageBand: b,
        code: `GELDS-${d.slice(0, 3)}-${bi + 1}`,
        description: `${d} standard for ${b.replace("_", " ").toLowerCase()}.`,
      }))
    ),
  });

  // Approved curricula + TA pipeline
  const creative = await prisma.curriculum.create({
    data: {
      name: "The Creative Curriculum for Preschool (6th ed)",
      publisher: "Teaching Strategies",
      approvedByState: true,
      approvalDate: dateAgo(540),
      taResourcesJson: JSON.stringify({ trainingHrs: 24, coachContact: "ECE TA Center" }),
    },
  });
  const owl = await prisma.curriculum.create({
    data: {
      name: "OWL — Opening the World of Learning",
      publisher: "Savvas",
      approvedByState: true,
      approvalDate: dateAgo(720),
      taResourcesJson: JSON.stringify({ trainingHrs: 18, coachContact: "ECE TA Center" }),
    },
  });
  const highScope = await prisma.curriculum.create({
    data: {
      name: "HighScope Preschool Curriculum",
      publisher: "HighScope",
      approvedByState: true,
      approvalDate: dateAgo(900),
      taResourcesJson: JSON.stringify({ trainingHrs: 20, coachContact: "ECE TA Center" }),
    },
  });

  console.log("  ✓ NIEER catalog (benchmarks, standards, curricula)");

  // ─── Build evidence for each site at its score target ─────────────────
  const allSites = [
    {
      site: site1,                                    // Magnolia — target 10/10
      target: 10,
      facilityId: prekFacility1.facility.id,
      curriculum: creative,
      taHrs: 36,
    },
    {
      site: site2,                                    // Bright Horizons — target 8/10
      target: 8,
      facilityId: prekFacility2.facility.id,
      curriculum: owl,
      taHrs: 12,
    },
    {
      site: probSite,                                 // Hillside — target 6/10
      target: 6,
      facilityId: issuedFacilities[3].facility.id,
      curriculum: highScope,
      taHrs: 0,
    },
  ];

  for (const ctx of allSites) {
    await prisma.curriculumAdoption.create({
      data: {
        siteId: ctx.site.id,
        curriculumId: ctx.curriculum.id,
        adoptedOn: dateAgo(180),
        trainingHoursLogged: ctx.taHrs > 0 ? 24 : 0,
        taContactHoursYtd: ctx.taHrs,
      },
    });

    const classes = await prisma.preKClass.findMany({ where: { siteId: ctx.site.id } });

    for (const c of classes) {
      // ── Lead teacher (with BA + ECE) for all targets
      const lead = await prisma.staff.create({
        data: {
          facilityId: ctx.facilityId,
          firstName: c.leadTeacher.replace(/^(Mr\.|Ms\.)\s*/, "").split(" ")[0] ?? "Lead",
          lastName: c.leadTeacher.replace(/^(Mr\.|Ms\.)\s*/, "").split(" ").slice(1).join(" ") || "Teacher",
          role: "LEAD",
          hireDate: dateAgo(400),
        },
      });
      await prisma.credential.create({
        data: {
          staffId: lead.id,
          type: "BA",
          field: "ECE",
          institution: "Georgia State University",
          awardedOn: dateAgo(1500),
          verifiedAt: dateAgo(380),
          verifiedBy: "patricia.williams@decal.example",
        },
      });

      // ── Assistant — BA-equivalent CDA at 8 & 10, "no CDA" at 6
      if (c.assistantTeacher && c.assistantTeacher !== "(vacancy)") {
        const ast = await prisma.staff.create({
          data: {
            facilityId: ctx.facilityId,
            firstName: c.assistantTeacher.replace(/^(Mr\.|Ms\.)\s*/, "").split(" ")[0] ?? "Asst",
            lastName: c.assistantTeacher.replace(/^(Mr\.|Ms\.)\s*/, "").split(" ").slice(1).join(" ") || "Aide",
            role: "ASSISTANT",
            hireDate: dateAgo(300),
          },
        });
        if (ctx.target >= 8) {
          await prisma.credential.create({
            data: {
              staffId: ast.id,
              type: "CDA",
              field: "ECE",
              institution: "Council for Professional Recognition",
              awardedOn: dateAgo(700),
              verifiedAt: dateAgo(290),
              verifiedBy: "patricia.williams@decal.example",
            },
          });
        }

        // PD records — 15+ hrs for ≥10/10, 8 hrs for 8/10 partial, 4 hrs for 6/10
        const pdHours = ctx.target === 10 ? 18 : ctx.target === 8 ? 8 : 4;
        await prisma.pdRecord.create({
          data: {
            staffId: ast.id,
            topic: "Pre-K math interactions",
            hours: pdHours,
            occurredOn: dateAgo(90),
            providerOrg: "Bright from the Start TA",
          },
        });
        if (ctx.target === 10) {
          await prisma.pdPlan.create({
            data: {
              staffId: ast.id,
              planYear: new Date().getFullYear(),
              goalsJson: JSON.stringify([
                { goal: "Increase instructional support score by 0.5", dueOn: daysFromNow(180).toISOString(), status: "OPEN" },
              ]),
              signedBy: "patricia.williams@decal.example",
              signedAt: dateAgo(60),
            },
          });
          await prisma.coachingSession.create({
            data: {
              staffId: ast.id,
              coachId: lead.id,
              occurredOn: dateAgo(30),
              focus: "CLASS — Instructional Support",
              feedbackJson: JSON.stringify({ notes: "Strong language modeling; build out concept development." }),
              followUpOn: daysFromNow(30),
            },
          });
        }

        await prisma.classAssignment.create({
          data: { classId: c.id, staffId: ast.id, role: "ASSISTANT", effectiveOn: dateAgo(120) },
        });
      }

      // Lead PD — same tiering
      const leadHrs = ctx.target === 10 ? 22 : ctx.target === 8 ? 10 : 5;
      await prisma.pdRecord.create({
        data: { staffId: lead.id, topic: "GELDS implementation", hours: leadHrs, occurredOn: dateAgo(75), providerOrg: "Bright from the Start TA" },
      });
      if (ctx.target === 10) {
        await prisma.pdPlan.create({
          data: {
            staffId: lead.id,
            planYear: new Date().getFullYear(),
            goalsJson: JSON.stringify([
              { goal: "Complete CLASS observer reliability", dueOn: daysFromNow(120).toISOString(), status: "OPEN" },
            ]),
            signedBy: "patricia.williams@decal.example",
            signedAt: dateAgo(60),
          },
        });
        await prisma.coachingSession.create({
          data: {
            staffId: lead.id,
            coachId: lead.id,
            occurredOn: dateAgo(45),
            focus: "Curriculum implementation",
            feedbackJson: JSON.stringify({ notes: "Pacing strong; lift small-group instruction." }),
            followUpOn: daysFromNow(45),
          },
        });
      }

      await prisma.classAssignment.create({
        data: { classId: c.id, staffId: lead.id, role: "LEAD", effectiveOn: dateAgo(150) },
      });

      // Ratio snapshot — 1:10 or better everywhere except Hillside
      await prisma.ratioSnapshot.create({
        data: {
          classId: c.id,
          date: dateAgo(7),
          childrenPresent: ctx.target === 6 ? 14 : Math.min(c.enrollment, 18),
          staffPresent: ctx.target === 6 ? 1 : 2,
          ratio: ctx.target === 6 ? 14 : Math.min(c.enrollment, 18) / 2,
        },
      });

      // Screenings — full vision/hearing/developmental coverage for 8 & 10
      if (ctx.target >= 8) {
        const sampleKids = [
          { f: "Aiden", l: "Garcia", dob: yearsAgo(4.2) },
          { f: "Mia", l: "Patel", dob: yearsAgo(4.6) },
          { f: "Noah", l: "Williams", dob: yearsAgo(4.4) },
        ];
        for (const k of sampleKids) {
          for (const t of ["VISION", "HEARING", "DEVELOPMENTAL"] as const) {
            await prisma.childScreening.create({
              data: {
                classId: c.id,
                childFirstName: k.f,
                childLastName: k.l,
                childDob: k.dob,
                type: t,
                tool: t === "DEVELOPMENTAL" ? "ASQ-3" : t === "VISION" ? "Snellen" : "OAE",
                performedOn: dateAgo(120),
                result: "PASS",
              },
            });
          }
        }
      } else {
        // Hillside — only 1 child screened, with an unresolved referral
        await prisma.childScreening.create({
          data: {
            classId: c.id,
            childFirstName: "Jamal",
            childLastName: "Brown",
            childDob: yearsAgo(4.0),
            type: "DEVELOPMENTAL",
            tool: "ASQ-3",
            performedOn: dateAgo(200),
            result: "REFER",
            referralStatus: "PENDING",
            referralProvider: "Babies Can't Wait — DeKalb",
          },
        });
      }

      // Observations — annual cycle for 10; one observation for 8; none for 6
      if (ctx.target === 10) {
        await prisma.classroomObservation.create({
          data: {
            classId: c.id,
            observerName: "Patricia Williams, CLASS-certified",
            tool: "CLASS",
            observedOn: dateAgo(120),
            domainScoresJson: JSON.stringify({ EMOTIONAL_SUPPORT: 6.1, CLASSROOM_ORG: 5.8, INSTRUCTIONAL_SUPPORT: 5.2 }),
            overallScore: 5.7,
          },
        });
      } else if (ctx.target === 8) {
        const obs = await prisma.classroomObservation.create({
          data: {
            classId: c.id,
            observerName: "Patricia Williams, CLASS-certified",
            tool: "CLASS",
            observedOn: dateAgo(150),
            domainScoresJson: JSON.stringify({ EMOTIONAL_SUPPORT: 5.4, CLASSROOM_ORG: 5.0, INSTRUCTIONAL_SUPPORT: 4.2 }),
            overallScore: 4.9,
          },
        });
        // Improvement plan linked — but not on every low-scoring class, hence PARTIAL
        if (c.className.includes("Bluebird")) {
          await prisma.improvementPlan.create({
            data: {
              siteId: ctx.site.id,
              triggeredByObsId: obs.id,
              goalsJson: JSON.stringify([
                { focus: "Instructional Support", action: "8-week coaching cycle", dueOn: daysFromNow(60).toISOString(), status: "OPEN" },
              ]),
              status: "ACTIVE",
            },
          });
        }
      }
      // ctx.target === 6: no observations → B10 NOT_MET
    }
  }

  console.log("  ✓ NIEER evidence seeded (Magnolia 10/10 · Bright Horizons 8/10 · Hillside 6/10)");

  // ── Background Checks ──────────────────────────────────────────────
  const bgChecks = [
    {
      subjectId: applicant.id,
      facilityId: issuedFacilities[0].facility.id,
      applicantType: "DIRECTOR",
      status: "DETERMINATION_COMPREHENSIVE",
      determinationType: "COMPREHENSIVE",
      outcome: "SATISFACTORY",
      appliedAgo: 80, fingerAgo: 70, decidedAgo: 50, expiresInDays: 5 * 365 - 50,
    },
    {
      subjectId: applicant2.id,
      facilityId: null,
      applicantType: "DIRECTOR",
      status: "SEARCHES_IN_PROGRESS",
      appliedAgo: 5, fingerAgo: 2, decidedAgo: null, expiresInDays: null,
    },
    {
      subjectId: applicant3.id,
      facilityId: null,
      applicantType: "EMPLOYEE",
      status: "DETERMINATION_NATIONAL",
      determinationType: "NATIONAL",
      outcome: "SATISFACTORY",
      appliedAgo: 12, fingerAgo: 8, decidedAgo: 4, expiresInDays: 41, // 45-day national
    },
    {
      subjectId: parent.id,
      facilityId: null,
      applicantType: "RESIDENT_17PLUS",
      status: "UNSATISFACTORY",
      determinationType: "COMPREHENSIVE",
      outcome: "UNSATISFACTORY",
      reasonCode: "FELONY_OTHER",
      reasonText: "Felony conviction (mitigable). Applicant may file appeal at OSAH.",
      appealEligible: true,
      appliedAgo: 30, fingerAgo: 25, decidedAgo: 12, expiresInDays: null,
    },
    {
      subjectId: applicant4.id,
      facilityId: issuedFacilities[3].facility.id,
      applicantType: "DIRECTOR",
      status: "LIVESCAN_SCHEDULED",
      appliedAgo: 2, fingerAgo: null, decidedAgo: null, expiresInDays: null,
    },
  ];
  for (const bc of bgChecks) {
    const ueid = "UEID-" + Math.floor(100000000 + Math.random() * 900000000);
    await prisma.backgroundCheck.create({
      data: {
        subjectId: bc.subjectId,
        facilityId: bc.facilityId,
        applicantType: bc.applicantType,
        ueid,
        vendor: "IDEMIA",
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
            { eventType: "APPLICATION_SUBMITTED", note: "CBC application submitted in portal", createdAt: dateAgo(bc.appliedAgo) },
            ...(bc.fingerAgo != null
              ? [{ eventType: "BIOMETRICS_CAPTURED", note: `Livescan completed at IDEMIA · UEID ${ueid}`, createdAt: dateAgo(bc.fingerAgo) }]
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

  // ── Adverse Actions ────────────────────────────────────────────────
  const aaCases = [
    {
      facility: issuedFacilities[3].facility, // Hillside
      caseNumber: "AA-2026-0014",
      category: "INTERMEDIATE",
      actionType: "FINE",
      violationClass: "C",
      historyLevel: "II",
      status: "RESPONSE_PENDING",
      fineAmount: 1500,
      fineDueAt: daysFromNow(20),
      findings: [
        { ruleCode: ".32(1)(a)", description: "Infant ratio exceeded — observed 1:8 instead of 1:6", severity: "C" },
        { ruleCode: ".14(1)", description: "Two staff with expired pediatric CPR certifications", severity: "C" },
      ],
      issuedAgo: 5,
    },
    {
      facility: issuedFacilities[0].facility, // Acorn
      caseNumber: "AA-2025-0098",
      category: "PREVENTION",
      actionType: "CITATION",
      violationClass: "B",
      historyLevel: "I",
      status: "RESOLVED_SETTLED",
      fineAmount: 0,
      findings: [
        { ruleCode: ".27(1)", description: "License not posted in visible location at time of inspection", severity: "A" },
      ],
      issuedAgo: 120,
      resolvedAt: dateAgo(90),
    },
    {
      facility: issuedFacilities[2].facility, // Osei
      caseNumber: "AA-2026-0021",
      category: "INTERMEDIATE",
      actionType: "RESTRICTED_LICENSE",
      violationClass: "C",
      historyLevel: "III",
      status: "APPEAL_PENDING",
      fineAmount: 2500,
      fineDueAt: daysFromNow(10),
      appealFiledAt: dateAgo(2),
      hearingScheduledAt: daysFromNow(35),
      findings: [
        { ruleCode: ".11(2)", description: "Discipline policy violations — confirmed by parent complaint", severity: "C" },
        { ruleCode: ".21(1)(p)", description: "Emergency drill records incomplete", severity: "B" },
      ],
      issuedAgo: 10,
    },
  ];
  for (const aa of aaCases) {
    await prisma.adverseAction.create({
      data: {
        facilityId: aa.facility.id,
        issuerId: regulator.id,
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
        findings: { create: aa.findings.map((f) => ({ ...f })) },
      },
    });
  }

  console.log("  ✓ Adverse actions (3)");

  // ── CAPS Subsidy ──────────────────────────────────────────────────
  // Aisha Walker — APPROVED case w/ scholarships at Acorn (2 stars)
  const acorn = issuedFacilities[0].facility;
  const brightHorizons = issuedFacilities[1].facility;

  const aishaApp = await prisma.capsApplication.create({
    data: {
      applicantId: parent.id,
      caseNumber: "CAPS-2026-001234",
      status: "APPROVED",
      householdSize: 3,
      monthlyIncome: 3200,
      smiPercent: 71,
      activityType: "EMPLOYMENT",
      activityHoursPerWeek: 36,
      priorityGroup: "VLI",
      county: "DeKalb",
      citizenshipVerified: true,
      immunizationVerified: true,
      submittedAt: dateAgo(40),
      decidedAt: dateAgo(33),
      certifiedUntil: daysFromNow(330),
      familyFeeMonthly: 80,
      reviewerNotes: "Eligible — VLI priority group; full activity verification complete.",
      children: {
        create: [
          { firstName: "Zara", lastName: "Walker", dateOfBirth: yearsAgo(2.5), ageGroup: "TODDLER" },
          { firstName: "Theo", lastName: "Walker", dateOfBirth: yearsAgo(4.5), ageGroup: "PRESCHOOL" },
        ],
      },
    },
  });
  await prisma.capsScholarship.createMany({
    data: [
      {
        applicationId: aishaApp.id,
        childId: "child-zara",
        childName: "Zara Walker",
        facilityId: acorn.id,
        scheduleType: "FULL_TIME",
        weeklyRate: 233,  // 185 base * 1.25 (2-star uplift)
        qrUpliftPct: 25,
        effectiveAt: dateAgo(30),
        endsAt: daysFromNow(335),
        status: "ACTIVE",
      },
      {
        applicationId: aishaApp.id,
        childId: "child-theo",
        childName: "Theo Walker",
        facilityId: acorn.id,
        scheduleType: "FULL_TIME",
        weeklyRate: 213,  // 170 base * 1.25
        qrUpliftPct: 25,
        effectiveAt: dateAgo(30),
        endsAt: daysFromNow(335),
        status: "ACTIVE",
      },
    ],
  });

  // Robert Kim — SUBMITTED awaiting eligibility decision
  await prisma.capsApplication.create({
    data: {
      applicantId: parent2.id,
      caseNumber: "CAPS-2026-001801",
      status: "SUBMITTED",
      householdSize: 4,
      monthlyIncome: 4100,
      smiPercent: 75,
      activityType: "EMPLOYMENT",
      activityHoursPerWeek: 40,
      priorityGroup: null,
      county: "Fulton",
      citizenshipVerified: true,
      immunizationVerified: false,
      submittedAt: dateAgo(2),
      children: {
        create: [
          { firstName: "Hana", lastName: "Kim", dateOfBirth: yearsAgo(1.5), ageGroup: "TODDLER" },
        ],
      },
    },
  });

  // CAPS provider payments — for Acorn
  const monthAgo = (n: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() - n);
    d.setDate(1);
    return d;
  };
  await prisma.capsPayment.createMany({
    data: [
      { facilityId: acorn.id, periodStart: monthAgo(2), periodEnd: monthAgo(1), totalChildren: 4, totalDaysAttended: 42, amount: 4220, status: "PAID", paidAt: dateAgo(28) },
      { facilityId: acorn.id, periodStart: monthAgo(1), periodEnd: monthAgo(0), totalChildren: 5, totalDaysAttended: 48, amount: 4824, status: "PAID", paidAt: dateAgo(2) },
      { facilityId: acorn.id, periodStart: monthAgo(0), periodEnd: daysFromNow(15), totalChildren: 5, totalDaysAttended: 9, amount: 1242, status: "PENDING", paidAt: null },
      { facilityId: brightHorizons.id, periodStart: monthAgo(2), periodEnd: monthAgo(1), totalChildren: 18, totalDaysAttended: 198, amount: 28640, status: "PAID", paidAt: dateAgo(28) },
      { facilityId: brightHorizons.id, periodStart: monthAgo(1), periodEnd: monthAgo(0), totalChildren: 22, totalDaysAttended: 233, amount: 33840, status: "PAID", paidAt: dateAgo(2) },
      { facilityId: brightHorizons.id, periodStart: monthAgo(0), periodEnd: daysFromNow(15), totalChildren: 22, totalDaysAttended: 44, amount: 6385, status: "PENDING", paidAt: null },
    ],
  });

  console.log("  ✓ CAPS subsidy data");

  // ── Federal report snapshot ────────────────────────────────────────
  await prisma.reportSnapshot.create({
    data: {
      reportType: "CCDBG_PERFORMANCE",
      periodLabel: "FY 2026 Q2",
      generatedAt: new Date(),
      metricsJson: JSON.stringify({
        licensedFacilities: 5,
        applicationsInPipeline: 7,
        crcCompletionRate: 0.94,
        crcAvgDaysToDetermination: 18,
        capsFamiliesServed: 1,
        capsChildrenServed: 2,
        capsAvgFamilyFee: 80,
        ratedFacilitiesCount: 4,
        ratedFacilitiesPct: 0.8,
        avgInspectionScore: 4.6,
        adverseActionsOpen: 2,
        adverseActionsClosed: 1,
        finesCollectedYTD: 0,
      }),
    },
  });

  console.log("  ✓ Reports");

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
      { resourceType: "CapsApplication", retentionDays: 2555, disposition: "ANONYMIZE", legalCitation: "CCDBG record retention", approvedBy: "Aegis Admin", approvedAt: dateAgo(60) },
      { resourceType: "ChildScreening", retentionDays: 2190, disposition: "ANONYMIZE", legalCitation: "HIPAA 6yr min", approvedBy: "Aegis Admin", approvedAt: dateAgo(60) },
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
        title: "Update Pre-K per-pupil grant amount to $7,800",
        category: "CONFIG",
        scopeFinancial: true,
        scopePci: false,
        scopePii: false,
        requestedBy: "patricia.williams@decal.example",
        approvedBy: "admin@demo.gov",
        approvedAt: dateAgo(45),
        deployedBy: "ops@decal.example",
        deployedAt: dateAgo(44),
        rollbackPlan: "Revert StateConfig entry PREK_PER_PUPIL_GRANT to $7,500.",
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

  console.log("\nDemo accounts:");
  console.log("  applicant@demo.gov  / demo1234   (Maria Chen)");
  console.log("  regulator@demo.gov  / demo1234   (Patricia Williams)");
  console.log("  inspector@demo.gov  / demo1234   (Michael Johnson)");
  console.log("  admin@demo.gov      / demo1234   (Aegis Admin)");
  console.log("  parent@demo.gov     / demo1234   (Aisha Walker)");
}

function calcFee(type: "CCLC" | "FCCLH", capacity: number): number {
  if (type === "FCCLH") return 50;
  if (capacity <= 25) return 50;
  if (capacity <= 50) return 100;
  if (capacity <= 100) return 150;
  if (capacity <= 200) return 200;
  return 250;
}

function yearsAgo(years: number): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - Math.floor(years));
  d.setMonth(d.getMonth() - Math.round((years - Math.floor(years)) * 12));
  return d;
}

function allDocsAccepted(type: "CCLC" | "FCCLH", uploadedAt: Date) {
  const baseDocs = [
    { kind: "IDENTITY_AFFIDAVIT", fileName: "lawful_presence_affidavit.pdf", sizeBytes: 184320 },
    { kind: "OWNERSHIP_PROOF", fileName: "lease_or_deed.pdf", sizeBytes: 422960 },
    { kind: "LOM_CERTIFICATE", fileName: "lom_certificate.pdf", sizeBytes: 95300 },
    { kind: "DIRECTOR_TRAINING", fileName: "training_cert.pdf", sizeBytes: 312800 },
    { kind: "CPR_FIRST_AID", fileName: "cpr_pediatric.pdf", sizeBytes: 88400 },
    { kind: "EMPLOYMENT_HISTORY", fileName: "employment_history.pdf", sizeBytes: 128500 },
    { kind: "BACKGROUND_CHECK", fileName: "crc_satisfactory.pdf", sizeBytes: 78200 },
    { kind: "OPERATIONAL_PLAN", fileName: "operational_plan.pdf", sizeBytes: 198100 },
    { kind: "ZONING_LETTER", fileName: "zoning.pdf", sizeBytes: 65300 },
    { kind: "HEALTH_DEPT_LETTER", fileName: "health_dept.pdf", sizeBytes: 110200 },
  ];
  const cclcExtras = [
    { kind: "CREDENTIALS", fileName: "education_credentials.pdf", sizeBytes: 156000 },
    { kind: "FLOOR_PLAN", fileName: "floor_plan.pdf", sizeBytes: 1240000 },
    { kind: "SITE_PLAN", fileName: "site_plan.pdf", sizeBytes: 980000 },
    { kind: "FIRE_CO", fileName: "fire_co.pdf", sizeBytes: 110000 },
    { kind: "BUILDING_CO", fileName: "building_co.pdf", sizeBytes: 102000 },
  ];
  return [...baseDocs, ...(type === "CCLC" ? cclcExtras : [])].map((d) => ({
    ...d,
    status: "ACCEPTED",
    uploadedAt,
  }));
}

async function wipe() {
  // NIEER tables first (most leafs)
  await prisma.nieerAssessment.deleteMany();
  await prisma.improvementPlan.deleteMany();
  await prisma.classroomObservation.deleteMany();
  await prisma.childScreening.deleteMany();
  await prisma.ratioSnapshot.deleteMany();
  await prisma.classAssignment.deleteMany();
  await prisma.coachingSession.deleteMany();
  await prisma.pdPlan.deleteMany();
  await prisma.pdRecord.deleteMany();
  await prisma.credential.deleteMany();
  await prisma.staff.deleteMany();
  await prisma.curriculumAdoption.deleteMany();
  await prisma.curriculum.deleteMany();
  await prisma.learningStandard.deleteMany();
  await prisma.nieerBenchmark.deleteMany();

  await prisma.applicationEvent.deleteMany();
  await prisma.inspectionFinding.deleteMany();
  await prisma.inspection.deleteMany();
  await prisma.license.deleteMany();
  await prisma.document.deleteMany();
  await prisma.application.deleteMany();
  await prisma.preKClass.deleteMany();
  await prisma.preKSite.deleteMany();
  await prisma.qualityPortfolio.deleteMany();
  await prisma.capsAttendance.deleteMany();
  await prisma.capsPayment.deleteMany();
  await prisma.capsScholarship.deleteMany();
  await prisma.capsChild.deleteMany();
  await prisma.capsApplication.deleteMany();
  await prisma.adverseActionFinding.deleteMany();
  await prisma.adverseAction.deleteMany();
  await prisma.backgroundCheckEvent.deleteMany();
  await prisma.backgroundCheck.deleteMany();
  await prisma.reportSnapshot.deleteMany();
  await prisma.facility.deleteMany();
  await prisma.stateConfig.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.user.deleteMany();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
