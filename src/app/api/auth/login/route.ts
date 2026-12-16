import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loginByEmail } from "@/lib/auth";
import { audit, networkContext } from "@/lib/compliance/audit";

// PUBLIC route (allow-list exception): anyone may attempt to sign in.

const Schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const net = networkContext(req);
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const user = await loginByEmail(parsed.data.email, parsed.data.password);
  if (!user) {
    await audit({
      action: "LOGIN_FAILED",
      resourceType: "User",
      outcome: "DENIED",
      severity: "WARN",
      classification: "PII",
      actorEmail: parsed.data.email,
      ...net,
      frameworks: ["NIST_AU-2", "SOC2_CC7.2", "PCI_DSS_10.2.4"],
    });
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }
  await audit({
    action: "LOGIN",
    resourceType: "User",
    resourceId: user.id,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    classification: "PII",
    ...net,
    frameworks: ["NIST_AU-2", "SOC2_CC7.2", "PCI_DSS_10.2.5"],
  });
  const redirectTo =
    user.role === "INSPECTOR"
      ? "/inspector"
      : user.role === "REGULATOR" || user.role === "ADMIN"
      ? "/regulator"
      : user.role === "PARENT"
      ? "/parent"
      : "/applicant";
  return NextResponse.json({ ok: true, redirectTo });
}
