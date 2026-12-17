import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { registerUser } from "@/lib/auth";
import { audit, networkContext } from "@/lib/compliance/audit";

// PUBLIC route (allow-list exception): self-registration, limited to the
// provider (APPLICANT) and PARENT roles by the schema below.

const Schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(200),
  role: z.enum(["APPLICANT", "PARENT"]).default("APPLICANT"),
});

export async function POST(req: NextRequest) {
  const net = networkContext(req);
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  try {
    const user = await registerUser(parsed.data.email, parsed.data.password, parsed.data.name, parsed.data.role);
    const actor = { actorId: user.id, actorEmail: user.email, actorRole: user.role };
    // The account is created, then signed in automatically: one entry each.
    await audit({
      action: "WRITE",
      resourceType: "User",
      resourceId: user.id,
      ...actor,
      classification: "PII",
      ...net,
      context: { event: "ACCOUNT_CREATED", role: user.role },
      frameworks: ["AUDIT", "ACCESS"],
    });
    await audit({
      action: "LOGIN",
      resourceType: "User",
      resourceId: user.id,
      ...actor,
      classification: "PII",
      ...net,
      context: { event: "AUTO_SIGN_IN_AFTER_REGISTER" },
      frameworks: ["AUDIT", "ACCESS"],
    });
    const redirectTo = parsed.data.role === "PARENT" ? "/parent" : "/applicant";
    return NextResponse.json({ ok: true, redirectTo });
  } catch (e: unknown) {
    // Only the known, user-facing message is returned; anything else
    // (database errors) stays in the server log.
    if (e instanceof Error && e.message === "Email already registered") {
      await audit({
        action: "WRITE",
        resourceType: "User",
        outcome: "DENIED",
        severity: "WARN",
        classification: "PII",
        actorEmail: parsed.data.email,
        ...net,
        context: { event: "REGISTER_FAILED", reason: "DUPLICATE_EMAIL" },
        frameworks: ["AUDIT", "ACCESS"],
      });
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    console.error("[register]", e);
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}
