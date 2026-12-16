import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { calcSmiPercent, familyFeeMonthly } from "@/lib/reference";

const Schema = z.object({
  householdSize: z.number().int().positive(),
  monthlyIncome: z.number().nonnegative(),
  activityType: z.string(),
  activityHoursPerWeek: z.number().int().nonnegative(),
  priorityGroup: z.string().optional().default(""),
  county: z.string().min(1),
  citizenshipVerified: z.boolean(),
  immunizationVerified: z.boolean(),
  children: z
    .array(
      z.object({
        firstName: z.string(),
        lastName: z.string(),
        dateOfBirth: z.string(),
        ageGroup: z.string(),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  // Parents apply for the subsidy for their own household.
  const g = await requireRole(["PARENT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const d = parsed.data;
  const smiPercent = calcSmiPercent(d.monthlyIncome, d.householdSize);
  const fee = familyFeeMonthly(d.monthlyIncome, d.householdSize);

  const caseNumber = `CAPS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  const c = await prisma.capsApplication.create({
    data: {
      applicantId: session.userId,
      caseNumber,
      status: "SUBMITTED",
      householdSize: d.householdSize,
      monthlyIncome: d.monthlyIncome,
      smiPercent,
      activityType: d.activityType,
      activityHoursPerWeek: d.activityHoursPerWeek,
      priorityGroup: d.priorityGroup || null,
      county: d.county,
      citizenshipVerified: d.citizenshipVerified,
      immunizationVerified: d.immunizationVerified,
      submittedAt: new Date(),
      familyFeeMonthly: fee,
      children: {
        create: d.children
          .filter((c) => c.firstName.trim() || c.lastName.trim())
          .map((c) => ({
            firstName: c.firstName,
            lastName: c.lastName,
            dateOfBirth: c.dateOfBirth ? new Date(c.dateOfBirth) : new Date(),
            ageGroup: c.ageGroup,
          })),
      },
    },
  });

  return NextResponse.json({ id: c.id, caseNumber });
}
