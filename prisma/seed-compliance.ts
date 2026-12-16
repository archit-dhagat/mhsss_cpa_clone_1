// Phase 7a: demo content for the admin "Security and audit" console.
//
// Clear-first, so the seed can be re-run without `db:reset`. AuditLog is
// never cleared here: it is the tamper-evident chain.
//
// Everything below is illustrative demo data: supplier names are generic
// roles, not real companies; dates are relative to today; owners use the
// demo accounts. No encryption keys are registered, because the demo has
// no field-level encryption (see src/lib/compliance/encryption.ts).
import type { PrismaClient } from "@prisma/client";
import { CONTROL_CATALOG } from "../src/lib/compliance/controls";
import { DATA_MAP } from "../src/lib/compliance/classification";

const DAY = 24 * 60 * 60 * 1000;
const ago = (n: number) => new Date(Date.now() - n * DAY);
const ahead = (n: number) => new Date(Date.now() + n * DAY);

export async function seedCompliance(
  prisma: PrismaClient,
  users: { applicantId: string; regulatorId: string; inspectorId: string }
): Promise<void> {
  await prisma.$transaction([
    prisma.complianceControl.deleteMany(),
    prisma.dataClassification.deleteMany(),
    prisma.retentionPolicy.deleteMany(),
    prisma.encryptionKey.deleteMany(),
    prisma.poam.deleteMany(),
    prisma.vendorAssessment.deleteMany(),
    prisma.securityIncident.deleteMany(),
    prisma.changeRequest.deleteMany(),
    prisma.accessReview.deleteMany(),
    prisma.consentRecord.deleteMany(),
    prisma.dataSubjectRequest.deleteMany(),
  ]);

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
      reviewedAt: ago(30),
      reviewedBy: "admin@demo.gov",
    })),
  });

  // Illustrative periods until the agency's records schedule is confirmed.
  await prisma.retentionPolicy.createMany({
    data: [
      { resourceType: "AuditLog", retentionDays: 1095, disposition: "ARCHIVE", legalCitation: "Agency records schedule (to confirm)", approvedBy: "admin@demo.gov", approvedAt: ago(60) },
      { resourceType: "Document", retentionDays: 2555, disposition: "ARCHIVE", legalCitation: "Agency records schedule (to confirm)", approvedBy: "admin@demo.gov", approvedAt: ago(60) },
      { resourceType: "BackgroundCheck", retentionDays: 1825, disposition: "ANONYMIZE", legalCitation: "Agency records schedule (to confirm)", approvedBy: "admin@demo.gov", approvedAt: ago(60) },
      { resourceType: "CapsApplication", retentionDays: 2555, disposition: "ANONYMIZE", legalCitation: "Agency records schedule (to confirm)", approvedBy: "admin@demo.gov", approvedAt: ago(60) },
    ],
  });

  await prisma.poam.createMany({
    data: [
      { poamNumber: "ACT-2026-0001", title: "Two-step sign-in for staff", weaknessDescription: "Officers, inspectors and administrators sign in with a password only.", controlCode: "AC-04", severity: "HIGH", status: "IN_PROGRESS", pointOfContact: "admin@demo.gov", identifiedAt: ago(45), targetCloseAt: ahead(30) },
      { poamNumber: "ACT-2026-0002", title: "Encrypt stored personal data", weaknessDescription: "Personal data is held in the database without field-level encryption. The code has a placeholder only.", controlCode: "DP-03", severity: "CRITICAL", status: "OPEN", pointOfContact: "admin@demo.gov", identifiedAt: ago(60), targetCloseAt: ahead(45) },
      { poamNumber: "ACT-2026-0003", title: "Off-site copy of the audit log", weaknessDescription: "The audit log is kept only in the main database.", controlCode: "AU-03", severity: "MODERATE", status: "OPEN", pointOfContact: "admin@demo.gov", identifiedAt: ago(20), targetCloseAt: ahead(60) },
      { poamNumber: "ACT-2026-0004", title: "Legal review against the Data Protection Act 2023", weaknessDescription: "The portal has not yet been reviewed by the Ministry's legal team.", controlCode: "DP-06", severity: "HIGH", status: "OPEN", pointOfContact: "admin@demo.gov", identifiedAt: ago(10), targetCloseAt: ahead(90) },
      { poamNumber: "ACT-2026-0005", title: "Backups for the chosen hosting", weaknessDescription: "Backup and restore depend on the hosting decision.", controlCode: "RS-01", severity: "MODERATE", status: "DELAYED", pointOfContact: "admin@demo.gov", identifiedAt: ago(40), targetCloseAt: ago(3) },
    ],
  });

  // Generic supplier roles, not real companies.
  await prisma.vendorAssessment.createMany({
    data: [
      { vendorName: "Hosting provider", service: "Servers and database", dataSharedCategories: "PII,CONFIDENTIAL", attestationType: null, dpaSigned: false, riskRating: "HIGH", notes: "To be selected." },
      { vendorName: "SMS gateway", service: "Text message alerts", dataSharedCategories: "PII", attestationOn: ago(90), attestationExpiresOn: ahead(275), dpaSigned: true, riskRating: "MODERATE" },
      { vendorName: "Email delivery service", service: "Account and status emails", dataSharedCategories: "PII", attestationOn: ago(60), attestationExpiresOn: ahead(305), dpaSigned: true, riskRating: "MODERATE" },
      { vendorName: "Payment provider", service: "Licence fee payments", dataSharedCategories: "CONFIDENTIAL", dpaSigned: false, riskRating: "MODERATE", notes: "Not live; fees use a mock payment." },
    ],
  });

  await prisma.securityIncident.createMany({
    data: [
      { caseNumber: "INC-2026-0001", detectedAt: ago(28), reportedAt: ago(28), closedAt: ago(20), severity: "LOW", category: "PHISHING", status: "CLOSED", affectedSystems: "Staff email", affectedRecordsCount: 0, classification: "INTERNAL", rootCause: "Phishing email reported by an officer; no password entered.", lessonsLearned: "Reminder sent to all staff." },
      { caseNumber: "INC-2026-0002", detectedAt: ago(3), severity: "MEDIUM", category: "UNAUTH_ACCESS", status: "CONTAINED", affectedSystems: "Provider portal sign-in", affectedRecordsCount: 0, classification: "PII", containmentNotes: "Repeated failed sign-ins from one address; blocked." },
    ],
  });

  await prisma.changeRequest.createMany({
    data: [
      { ticketNumber: "CHG-2026-0042", title: "Update day care licence fee", category: "CONFIG", scopeFinancial: true, requestedBy: "regulator@demo.gov", approvedBy: "admin@demo.gov", approvedAt: ago(45), deployedBy: "admin@demo.gov", deployedAt: ago(44), rollbackPlan: "Restore the previous fee setting.", status: "DEPLOYED" },
      { ticketNumber: "CHG-2026-0061", title: "Online licence fee payments", category: "FEATURE", scopeFinancial: true, scopePci: true, scopePii: true, requestedBy: "admin@demo.gov", status: "REVIEW" },
      { ticketNumber: "CHG-2026-0064", title: "Add two-step sign-in for staff", category: "FEATURE", scopePii: true, requestedBy: "admin@demo.gov", status: "DRAFT" },
    ],
  });

  await prisma.accessReview.createMany({
    data: [
      { periodLabel: "2026 Q3", subjectUserId: users.regulatorId, systemScope: "Licensing console", roleAtReview: "REGULATOR", reviewerEmail: "admin@demo.gov", decision: "RETAIN", decidedAt: ago(40) },
      { periodLabel: "2026 Q3", subjectUserId: users.inspectorId, systemScope: "Inspector workspace", roleAtReview: "INSPECTOR", reviewerEmail: "admin@demo.gov", decision: "RETAIN", decidedAt: ago(40) },
      { periodLabel: "2026 Q3", subjectUserId: users.applicantId, systemScope: "Provider portal", roleAtReview: "APPLICANT", reviewerEmail: "admin@demo.gov", decision: "RETAIN", decidedAt: ago(40) },
    ],
  });
}
