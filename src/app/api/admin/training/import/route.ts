import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { parseEnrollmentCsv } from "@/lib/training/csv";
import { applySync } from "@/lib/training/match";
import { audit, networkContext } from "@/lib/compliance/audit";

export const dynamic = "force-dynamic";

const MAX_CSV_CHARS = 2_000_000;
const MAX_ROWS = 20_000;

const Body = z.object({
  csv: z.string().min(1, "The file is empty.").max(MAX_CSV_CHARS, "The file is too large (2 MB at most)."),
  fileName: z.string().trim().max(200).optional(),
});

// Import Coursera's enrolment report export. Nothing is applied when any line
// has an error: the admin fixes the file and imports it again.
export async function POST(req: NextRequest) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Choose a CSV file" }, { status: 400 });
  }

  const { rows, errors } = parseEnrollmentCsv(parsed.data.csv);
  if (errors.length) {
    return NextResponse.json({ error: "The file has errors. Nothing was imported.", errors: errors.slice(0, 50), errorCount: errors.length }, { status: 400 });
  }
  if (rows.length === 0) return NextResponse.json({ error: "The file has no rows." }, { status: 400 });
  if (rows.length > MAX_ROWS) {
    return NextResponse.json({ error: `The file has more than ${MAX_ROWS.toLocaleString("en-GY")} rows.` }, { status: 400 });
  }

  try {
    const result = await applySync(prisma, "CSV", rows);
    await audit({
      action: "WRITE",
      resourceType: "TrainingSyncRun",
      resourceId: result.runId,
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      classification: "PII",
      after: { mode: "CSV", rowsRead: result.rowsRead, rowsMatched: result.rowsMatched, rowsUnmatched: result.rowsUnmatched, promoted: result.promoted },
      context: { fileName: parsed.data.fileName ?? null },
      ...networkContext(req),
      frameworks: ["NIST_AU-2"],
    });
    return NextResponse.json({
      ok: true,
      runId: result.runId,
      rowsRead: result.rowsRead,
      rowsMatched: result.rowsMatched,
      rowsUnmatched: result.rowsUnmatched,
      promoted: result.promoted,
    });
  } catch (e) {
    const msg = (e instanceof Error ? e.message : "Import failed").slice(0, 300);
    return NextResponse.json({ error: `The import failed: ${msg}` }, { status: 500 });
  }
}
