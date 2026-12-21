import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { requiredDocs } from "@/lib/documents";
import { getLicenceFee } from "@/lib/config";

// Provider submits (or resubmits) their own application.
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const app = await prisma.application.findFirst({
    where: { id: params.id, applicantId: session.userId },
    include: { documents: { select: { kind: true, status: true, uploadedAt: true } } },
  });
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (app.status !== "DRAFT" && app.status !== "DOCS_REQUESTED") {
    return NextResponse.json({ error: "This application cannot be submitted now" }, { status: 400 });
  }

  // Every required document must be uploaded and not returned.
  const usable = new Set(app.documents.filter((d) => d.status !== "REJECTED").map((d) => d.kind));
  const missing = requiredDocs(app.licenseType).filter((d) => !usable.has(d.code));
  if (missing.length > 0) {
    return NextResponse.json(
      {
        error: `Upload these documents first: ${missing.map((d) => d.label).join(", ")}`,
        missing: missing.map((d) => ({ code: d.code, label: d.label })),
      },
      { status: 400 }
    );
  }

  // A resubmission must bring something new: at least one file uploaded after the CPA's request.
  if (app.status === "DOCS_REQUESTED") {
    const request = await prisma.applicationEvent.findFirst({
      where: { applicationId: app.id, toStatus: "DOCS_REQUESTED" },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (request && !app.documents.some((d) => d.status !== "REJECTED" && d.uploadedAt > request.createdAt)) {
      return NextResponse.json({ error: "Upload the requested document before resubmitting" }, { status: 400 });
    }
  }

  const next = "SUBMITTED";
  await prisma.application.update({
    where: { id: app.id },
    data: {
      status: next,
      submittedAt: app.submittedAt ?? new Date(),
      // The fee this application was submitted under: a later fee change does not reach it.
      feeAmount: app.feeAmount ?? (await getLicenceFee(app.licenseType)),
      events: {
        create: {
          eventType: "STATUS_CHANGE",
          fromStatus: app.status,
          toStatus: next,
          actorId: session.userId,
          note:
            app.status === "DOCS_REQUESTED"
              ? "Resubmitted after addressing requested documents"
              : "Application submitted for review",
        },
      },
    },
  });

  return NextResponse.json({ ok: true });
}
