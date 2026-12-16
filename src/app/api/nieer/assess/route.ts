import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import {
  persistAssessment,
  scoreClassLive,
  scoreSiteLive,
  scoreStateLive,
} from "@/lib/nieer-server";

const Schema = z.object({
  scopeType: z.enum(["CLASS", "SITE", "STATE"]),
  scopeId: z.string().optional(),
  persist: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT" || (session.role as string) === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    let card;
    if (parsed.data.scopeType === "STATE") card = await scoreStateLive();
    else if (parsed.data.scopeType === "SITE") {
      if (!parsed.data.scopeId)
        return NextResponse.json({ error: "scopeId required" }, { status: 400 });
      card = await scoreSiteLive(parsed.data.scopeId);
    } else {
      if (!parsed.data.scopeId)
        return NextResponse.json({ error: "scopeId required" }, { status: 400 });
      card = await scoreClassLive(parsed.data.scopeId);
    }
    if (parsed.data.persist) await persistAssessment(card, session.userId);
    return NextResponse.json({ ok: true, scorecard: card });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
