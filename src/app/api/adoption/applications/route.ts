import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { ADOPTION_APPLICANT_ROLES, nextReference } from "@/lib/adoption";
import { MAX_CHILDREN } from "@/lib/adoption-statuses";
import { REGIONS } from "@/lib/guyana";
import { audit, networkContext } from "@/lib/compliance/audit";

const text = (max = 200) => z.string().trim().min(1).max(max);
const opt = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));
const date = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");
const optDate = z
  .string()
  .optional()
  .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Invalid date")
  .transform((v) => (v ? new Date(v) : undefined));
const sex = z.enum(["MALE", "FEMALE"]);

const Applicant = z.object({
  firstName: text(80),
  surname: text(80),
  sex,
  dateOfBirth: date,
  occupation: text(120),
  address: text(300),
  country: text(80),
  address2: opt(300),
  country2: opt(80),
  telephone: text(40),
  email: z.string().trim().email().max(160).optional().or(z.literal("").transform(() => undefined)),
  countryOfBirth: text(80),
  nationality: text(80),
  ethnicOrigin: opt(80),
  religion: opt(80),
  relationshipToChild: opt(120),
});

const Reference = z.object({
  name: text(120),
  profession: text(120),
  address: text(300),
  localContact: text(60),
  overseasContact: opt(60),
  email: z.string().trim().email().max(160).optional().or(z.literal("").transform(() => undefined)),
});

const Child = z.object({
  firstName: text(80),
  surname: text(80),
  gender: sex,
  dateOfBirth: date,
  countryOfBirth: opt(80),
});

const BirthParent = z.object({
  firstName: opt(80),
  middleName: opt(80),
  surname: opt(80),
  dateOfBirth: optDate,
  countryOfBirth: opt(80),
  relationshipToApplicant: opt(120),
  lastKnownAddress: opt(300),
  deceased: z.boolean().default(false),
  dateOfDeath: optDate,
  causeOfDeath: opt(200),
});

const Medical = z.object({
  subject: z.enum(["APPLICANT", "SPOUSE", "CHILD"]),
  childPosition: z.number().int().min(1).max(MAX_CHILDREN).optional(),
  doctorName: text(120),
  examinedOn: date,
  fileName: text(200),
});

const Schema = z
  .object({
    type: z.enum(["ADOPTION", "FOSTER"]),
    regionId: z.string().refine((r) => REGIONS.some((x) => x.id === r), "Choose a region"),
    maritalStatus: z.enum(["SINGLE", "MARRIED", "SEPARATED", "DIVORCED", "WIDOWED", "COMMON_LAW"]),
    applicants: z.array(Applicant).min(1).max(2),
    references: z.array(Reference).length(2),
    children: z.array(Child).max(MAX_CHILDREN),
    childCurrentCaregiver: opt(160),
    caregiverRelationship: opt(120),
    childCurrentAddress: opt(300),
    reasonForApplication: opt(1000),
    mother: BirthParent.optional(),
    father: BirthParent.optional(),
    medicals: z.array(Medical).max(8),
    declarationNoPayment: z.literal(true),
    declarationTrue: z.literal(true),
  })
  // Form A is about named children; the foster form is not yet researched,
  // so children are optional for foster applications (illustrative).
  .refine((d) => d.type === "FOSTER" || d.children.length >= 1, { message: "Add at least one child", path: ["children"] });

// A signed-in parent / guardian submits Form A (plus Form B file names).
export async function POST(req: NextRequest) {
  const g = await requireRole(ADOPTION_APPLICANT_ROLES);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the form", issues: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;
  const childCount = d.children.length;
  if (d.medicals.some((m) => m.subject === "CHILD" && (!m.childPosition || m.childPosition > childCount))) {
    return NextResponse.json({ error: "A child medical refers to a child not on the form" }, { status: 400 });
  }

  const created = await prisma.$transaction(async (tx) => {
    const reference = await nextReference(tx, d.type === "FOSTER" ? "FC" : "AD");
    const parentRow = (parent: "MOTHER" | "FATHER", p: z.infer<typeof BirthParent> | undefined) =>
      p ? [{ parent, ...p }] : [];
    return tx.adoptionApplication.create({
      data: {
        reference,
        type: d.type,
        regionId: d.regionId,
        status: "SUBMITTED",
        maritalStatus: d.maritalStatus,
        applicantUserId: session.userId,
        childCurrentCaregiver: d.childCurrentCaregiver,
        caregiverRelationship: d.caregiverRelationship,
        childCurrentAddress: d.childCurrentAddress,
        reasonForApplication: d.reasonForApplication,
        declarationAcceptedAt: new Date(),
        applicants: {
          create: d.applicants.map((a, i) => ({ ...a, position: i + 1, dateOfBirth: new Date(a.dateOfBirth) })),
        },
        references: { create: d.references.map((r, i) => ({ ...r, position: i + 1 })) },
        children: {
          create: d.children.map((c, i) => ({ ...c, position: i + 1, dateOfBirth: new Date(c.dateOfBirth) })),
        },
        birthParents: { create: [...parentRow("MOTHER", d.mother), ...parentRow("FATHER", d.father)] },
        medicals: {
          create: d.medicals.map((m) => ({
            subject: m.subject,
            childPosition: m.subject === "CHILD" ? m.childPosition : null,
            doctorName: m.doctorName,
            examinedOn: new Date(m.examinedOn),
            fileName: m.fileName,
          })),
        },
        events: { create: { eventType: "SUBMITTED", toStatus: "SUBMITTED", actorId: session.userId } },
      },
      select: { id: true, reference: true },
    });
  });

  await audit({
    action: "WRITE",
    resourceType: "AdoptionApplication",
    resourceId: created.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    after: { reference: created.reference, status: "SUBMITTED", type: d.type },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });

  return NextResponse.json({ ok: true, id: created.id, reference: created.reference });
}
