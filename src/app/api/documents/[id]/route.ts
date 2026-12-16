import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";

// Provider removes a document from their own application while it is
// still editable (draft or documents requested). Admin may remove any.
const EDITABLE = ["DRAFT", "DOCS_REQUESTED"];

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const doc = await prisma.document.findUnique({
    where: { id: params.id },
    include: { application: { select: { applicantId: true, status: true } } },
  });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (session.role === "APPLICANT") {
    if (doc.application.applicantId !== session.userId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (!EDITABLE.includes(doc.application.status)) {
      return NextResponse.json({ error: "Application is not editable" }, { status: 400 });
    }
  }

  await prisma.document.delete({ where: { id: doc.id } });
  return NextResponse.json({ ok: true });
}
