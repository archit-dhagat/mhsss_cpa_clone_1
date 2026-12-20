import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { getProvider, providerName } from "@/lib/training/provider";
import { applySync } from "@/lib/training/match";
import type { SyncMode } from "@/lib/training/types";
import { audit, networkContext } from "@/lib/compliance/audit";

export const dynamic = "force-dynamic";

const errorText = (e: unknown) => (e instanceof Error ? e.message : "The sync failed").slice(0, 300);

// "Sync now": read progress from the configured provider and apply it.
export async function POST(req: NextRequest) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  let mode: SyncMode;
  let provider;
  try {
    const name = providerName();
    if (name === "csv") {
      return NextResponse.json({ error: "Progress is imported from the Coursera report. Use Import instead." }, { status: 409 });
    }
    mode = name === "mock" ? "MOCK" : "API";
    provider = getProvider();
  } catch (e) {
    return NextResponse.json({ error: errorText(e) }, { status: 503 });
  }

  let rows;
  try {
    rows = await provider.fetchProgress();
  } catch (e) {
    await prisma.trainingSyncRun.create({
      data: { mode, finishedAt: new Date(), error: errorText(e) },
    });
    return NextResponse.json({ error: `Could not read progress from the provider: ${errorText(e)}` }, { status: 502 });
  }

  try {
    const result = await applySync(prisma, mode, rows);
    await audit({
      action: "WRITE",
      resourceType: "TrainingSyncRun",
      resourceId: result.runId,
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      classification: "PII",
      after: {
        mode,
        rowsRead: result.rowsRead,
        rowsMatched: result.rowsMatched,
        rowsUnmatched: result.rowsUnmatched,
        promoted: result.promoted,
      },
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
    // applySync has already recorded a failed run.
    return NextResponse.json({ error: `The sync failed: ${errorText(e)}` }, { status: 500 });
  }
}
