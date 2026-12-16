import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { CASE_STAFF_ROLES, canStaffAccessRegion, nextReference } from "@/lib/adoption";
import { CARE_TYPES, REFERRAL_REASONS, REFERRAL_SOURCES } from "@/lib/referrals";
import { audit, networkContext } from "@/lib/compliance/audit";
import { REGIONS } from "@/lib/guyana";

const values = <T extends readonly { value: string }[]>(l: T) => l.map((o) => o.value) as [string, ...string[]];

const Schema = z.object({
  childFirstName: z.string().trim().min(1).max(80),
  childSurname: z.string().trim().min(1).max(80),
  childDateOfBirth: z.string().refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).getTime() <= Date.now(), "Invalid date"),
  regionId: z.string().refine((r) => REGIONS.some((x) => x.id === r), "Choose a region"),
  careType: z.enum(values(CARE_TYPES)),
  reasonCategory: z.enum(values(REFERRAL_REASONS)),
  referrerSource: z.enum(values(REFERRAL_SOURCES)),
  note: z.string().trim().max(2000).optional(),
});

// Open a referral of a child to day or night care (officer's own region).
export async function POST(req: NextRequest) {
  const g = await requireRole(CASE_STAFF_ROLES);
  if (!g.ok) return g.response;
  const session = g.session;
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the form" }, { status: 400 });
  const d = parsed.data;
  if (!canStaffAccessRegion(session, d.regionId)) {
    return NextResponse.json({ error: "You can only refer children in your region" }, { status: 403 });
  }

  const created = await prisma.$transaction(async (tx) =>
    tx.childReferral.create({
      data: {
        reference: await nextReference(tx, "RF"),
        childFirstName: d.childFirstName,
        childSurname: d.childSurname,
        childDateOfBirth: new Date(d.childDateOfBirth),
        regionId: d.regionId,
        careType: d.careType,
        reasonCategory: d.reasonCategory,
        referrerSource: d.referrerSource,
        referringOfficerId: session.userId,
        note: d.note || null,
      },
      select: { id: true, reference: true },
    })
  );
  await audit({
    action: "WRITE",
    resourceType: "ChildReferral",
    resourceId: created.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    after: { reference: created.reference, status: "OPEN" },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true, id: created.id, reference: created.reference });
}
