import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { registerUser } from "@/lib/auth";

// PUBLIC route (allow-list exception): self-registration, limited to the
// provider (APPLICANT) and PARENT roles by the schema below.

const Schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["APPLICANT", "PARENT"]).default("APPLICANT"),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  try {
    await registerUser(parsed.data.email, parsed.data.password, parsed.data.name, parsed.data.role);
    const redirectTo = parsed.data.role === "PARENT" ? "/parent" : "/applicant";
    return NextResponse.json({ ok: true, redirectTo });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Registration failed" }, { status: 400 });
  }
}
