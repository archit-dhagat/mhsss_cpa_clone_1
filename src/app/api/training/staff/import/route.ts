import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { facilityScope } from "@/lib/scope";
import { audit, networkContext } from "@/lib/compliance/audit";
import { newExternalId } from "@/lib/training/external-id";
import { parseRosterCsv } from "@/lib/training/csv";
import { firstIssue, importSchema, validRowLines } from "../_lib/rules";

// Roster upload: all rows are added, or none. Every problem is returned with
// its line number so the owner can fix the file and upload it again.

export async function POST(req: NextRequest) {
  const g = await requireRole(["APPLICANT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const parsed = importSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json(firstIssue(parsed.error), { status: 400 });
  const { facilityId, csv } = parsed.data;

  const facility = await prisma.facility.findFirst({
    where: { AND: [{ id: facilityId }, facilityScope(session)] },
    select: { id: true, status: true },
  });
  if (!facility) return NextResponse.json({ error: "Centre not found" }, { status: 404 });
  if (facility.status !== "ACTIVE") {
    return NextResponse.json({ error: "Staff can only be added to an active centre." }, { status: 409 });
  }

  const { rows, errors } = parseRosterCsv(csv);
  if (!errors.length && rows.length === 0) errors.push({ line: 2, message: "The file has no staff rows." });

  // Emails already on this centre's active roster (stops a double upload).
  const emails = rows.map((r) => r.email).filter((e): e is string => !!e);
  if (emails.length) {
    const existing = await prisma.centreStaff.findMany({
      where: { facilityId: facility.id, status: "ACTIVE", email: { in: emails } },
      select: { email: true },
    });
    const taken = new Set(existing.map((e) => (e.email ?? "").toLowerCase()));
    if (taken.size) {
      const lineOf = validRowLines(csv, errors);
      rows.forEach((r, i) => {
        if (r.email && taken.has(r.email)) {
          errors.push({ line: lineOf[i] ?? 0, field: "Email", message: "Already on this centre's roster." });
        }
      });
    }
  }

  if (errors.length) {
    errors.sort((a, b) => a.line - b.line);
    return NextResponse.json({ error: "Nothing was added. Fix the rows below and upload again.", errors }, { status: 400 });
  }

  const created = await prisma.$transaction(async (tx) => {
    const ids: string[] = [];
    for (const r of rows) {
      const s = await tx.centreStaff.create({
        data: {
          facilityId: facility.id,
          fullName: r.fullName,
          email: r.email ?? null,
          phone: r.phone ?? null,
          position: r.position,
          startedAt: r.startDate,
          externalId: newExternalId(),
        },
        select: { id: true },
      });
      ids.push(s.id);
    }
    return ids;
  });

  await audit({
    action: "WRITE",
    resourceType: "CentreStaff",
    resourceId: facility.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    after: { facilityId: facility.id, added: created.length, staffIds: created },
    context: { operation: "import_csv" },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  return NextResponse.json({ ok: true, added: created.length }, { status: 201 });
}

