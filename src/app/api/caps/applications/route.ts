import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { ageGroupFor, canApply, childAgeOk, newCaseNumber, SUBSIDY_RULES } from "@/lib/subsidy";
import { findLicensedCentre } from "@/lib/subsidy-server";

// Working-parent childcare subsidy: a parent applies for their own children.

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid date");

const fileName = z.string().trim().min(1).max(200);

const Schema = z.object({
  parentPhone: z.string().trim().min(7).max(30),
  employerName: z.string().trim().min(2).max(120),
  jobTitle: z.string().trim().min(2).max(120),
  hoursPerWeek: z.number().int().min(1).max(100),
  children: z
    .array(
      z.object({
        firstName: z.string().trim().min(1).max(40),
        lastName: z.string().trim().min(1).max(40),
        dateOfBirth: isoDate,
      })
    )
    .min(1)
    .max(SUBSIDY_RULES.MAX_CHILDREN),
  centreId: z.string().min(1).max(64),
  documents: z.object({
    parentId: fileName,
    proofOfWork: fileName,
    birthCertificates: z.array(fileName),
  }),
});

export async function GET() {
  // List the signed-in parent's own cases.
  const g = await requireRole(["PARENT"]);
  if (!g.ok) return g.response;
  const cases = await prisma.capsApplication.findMany({
    where: { applicantId: g.session.userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, caseNumber: true, status: true, periodEnd: true, awardTotalGyd: true },
  });
  return NextResponse.json({ cases });
}

export async function POST(req: NextRequest) {
  const g = await requireRole(["PARENT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the form and try again." }, { status: 400 });
  }
  const d = parsed.data;

  if (d.documents.birthCertificates.length !== d.children.length) {
    return NextResponse.json({ error: "Add a birth certificate for each child." }, { status: 400 });
  }
  const now = new Date();
  if (d.children.some((c) => new Date(c.dateOfBirth) > now)) {
    return NextResponse.json({ error: "Date of birth cannot be in the future." }, { status: 400 });
  }
  if (!d.children.every((c) => childAgeOk(c.dateOfBirth, now))) {
    return NextResponse.json(
      { error: `Each child must be under ${SUBSIDY_RULES.CHILD_AGE_LIMIT_YEARS} years old.` },
      { status: 400 }
    );
  }

  // The chosen centre must be licensed now.
  const centre = await findLicensedCentre(d.centreId);
  if (!centre) {
    return NextResponse.json({ error: "Choose a licensed centre." }, { status: 400 });
  }

  // One open application at a time; renewals only near the end of an award.
  const existing = await prisma.capsApplication.findMany({
    where: { applicantId: session.userId },
    select: { status: true, periodEnd: true },
  });
  if (!canApply(existing, now)) {
    return NextResponse.json({ error: "You already have a subsidy application or award." }, { status: 409 });
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const caseNumber = newCaseNumber(now);
    try {
      const c = await prisma.$transaction(async (tx) => {
        const app = await tx.capsApplication.create({
          data: {
            applicantId: session.userId,
            caseNumber,
            status: "SUBMITTED",
            submittedAt: now,
            householdSize: 1 + d.children.length,
            activityType: "EMPLOYMENT",
            activityHoursPerWeek: d.hoursPerWeek,
            county: centre.region?.name ?? null,
            parentPhone: d.parentPhone,
            employerName: d.employerName,
            jobTitle: d.jobTitle,
            chosenFacilityId: centre.id,
            documents: {
              create: [
                { kind: "PARENT_ID", fileName: d.documents.parentId },
                { kind: "PROOF_OF_WORK", fileName: d.documents.proofOfWork },
              ],
            },
          },
        });
        // Each child, then that child's birth certificate (linked by child id).
        for (let i = 0; i < d.children.length; i++) {
          const ch = d.children[i];
          const child = await tx.capsChild.create({
            data: {
              applicationId: app.id,
              firstName: ch.firstName,
              lastName: ch.lastName,
              dateOfBirth: new Date(`${ch.dateOfBirth}T12:00:00Z`), // midday UTC: same calendar day in any time zone
              ageGroup: ageGroupFor(ch.dateOfBirth, now),
            },
          });
          await tx.capsDocument.create({
            data: {
              applicationId: app.id,
              kind: "BIRTH_CERTIFICATE",
              childId: child.id,
              fileName: d.documents.birthCertificates[i],
            },
          });
        }
        return app;
      });
      return NextResponse.json({ id: c.id, caseNumber });
    } catch (e: unknown) {
      // Retry only on a case-number collision.
      if ((e as { code?: string })?.code !== "P2002") throw e;
    }
  }
  return NextResponse.json({ error: "Please try again." }, { status: 500 });
}
