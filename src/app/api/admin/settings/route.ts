import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { audit, networkContext } from "@/lib/compliance/audit";
import { isLicenceType, type LicenceType } from "@/lib/guyana";
import { readSettingValue } from "@/lib/settings";
import {
  CONFIRMED_DOMAIN,
  SettingChangeSchema,
  checkSettingChange,
  fmtSettingValue,
  storedSettingText,
} from "@/lib/settings-defs";

// ADMIN only: change one national setting (licence fee, licensing rule or
// subsidy term). Settings are national, so no region scope applies.
// Every change needs a reason, is audited with before and after, and is
// filed in Change control as a live record.

/** Older licence type codes still accepted by normaliseLicenceType(). */
const LEGACY_TYPE_CODES: Record<LicenceType, string[]> = {
  DAY_CARE: ["CCLC"],
  NIGHT_CARE: [],
  HOME_BASED: ["FCCLH"],
};

function parseJson(text: string | undefined): unknown {
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Next "CHG-<year>-NNNN" after the highest in use. */
async function nextTicket(tx: Prisma.TransactionClient, year: number): Promise<string> {
  const prefix = `CHG-${year}-`;
  const rows = await tx.changeRequest.findMany({ where: { ticketNumber: { startsWith: prefix } }, select: { ticketNumber: true } });
  const max = rows.reduce((m, r) => Math.max(m, Number(r.ticketNumber.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function PUT(req: NextRequest) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;

  const parsed = SettingChangeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const reasonIssue = parsed.error.issues.some((i) => i.path[0] === "reason");
    return jsonError(reasonIssue ? "Give a reason of 5 to 500 characters." : "Invalid input.", 400);
  }
  const body = parsed.data;
  const checked = checkSettingChange(body);
  if (!checked.ok) return jsonError(checked.error, 400);
  const def = checked.def;

  const tenant = await prisma.tenant.findFirst({ where: { code: "GY" }, select: { id: true } });
  if (!tenant) return jsonError("Settings are not set up.", 500);

  const [row, confirmedRow] = await Promise.all([
    prisma.stateConfig.findFirst({ where: { domain: def.domain, key: def.key } }),
    prisma.stateConfig.findFirst({ where: { domain: CONFIRMED_DOMAIN, key: def.id } }),
  ]);
  const current = parseJson(row?.value);
  const beforeValue = readSettingValue(def, current);
  const wasConfirmed = parseJson(confirmedRow?.value) === true;
  const confirmed = def.illustrativeByDefault ? body.confirmed ?? wasConfirmed : false;
  if (beforeValue === body.value && confirmed === wasConfirmed) return jsonError("Nothing has changed.", 400);

  const now = new Date();
  const label = `${def.section}: ${def.label}`;
  const run = () =>
    prisma.$transaction(async (tx) => {
      // A fee change must not reach applications already submitted: give
      // submitted, unpaid applications of this type the fee they applied under.
      let feesKept = 0;
      if (def.domain === "FEE" && beforeValue !== body.value) {
        const type = def.key.replace(/^LICENCE_FEE_/, "");
        if (isLicenceType(type)) {
          const res = await tx.application.updateMany({
            where: {
              licenseType: { in: [type, ...LEGACY_TYPE_CODES[type]] },
              submittedAt: { not: null },
              feeAmount: null,
              feePaidAt: null,
            },
            data: { feeAmount: beforeValue },
          });
          feesKept = res.count;
        }
      }

      await tx.stateConfig.upsert({
        where: { tenantId_domain_key: { tenantId: tenant.id, domain: def.domain, key: def.key } },
        create: { tenantId: tenant.id, domain: def.domain, key: def.key, value: storedSettingText(def, body.value, current, confirmed) },
        update: { value: storedSettingText(def, body.value, current, confirmed) },
      });
      if (def.illustrativeByDefault && confirmed !== wasConfirmed) {
        if (confirmed) {
          await tx.stateConfig.upsert({
            where: { tenantId_domain_key: { tenantId: tenant.id, domain: CONFIRMED_DOMAIN, key: def.id } },
            create: { tenantId: tenant.id, domain: CONFIRMED_DOMAIN, key: def.id, value: "true" },
            update: { value: "true" },
          });
        } else {
          await tx.stateConfig.deleteMany({ where: { domain: CONFIRMED_DOMAIN, key: def.id } });
        }
      }

      const ticketNumber = await nextTicket(tx, now.getFullYear());
      const valueText =
        beforeValue === body.value
          ? `${fmtSettingValue(def, body.value)} confirmed by the CPA`
          : `${fmtSettingValue(def, beforeValue)} to ${fmtSettingValue(def, body.value)}`;
      await tx.changeRequest.create({
        data: {
          ticketNumber,
          title: `${label}, ${valueText}`,
          category: "CONFIG",
          scopeFinancial: def.unit === "gyd",
          requestedBy: g.session.email,
          deployedBy: g.session.email,
          deployedAt: now,
          rollbackPlan: `Set back to ${fmtSettingValue(def, beforeValue)}.`,
          status: "DEPLOYED",
        },
      });
      return { ticketNumber, feesKept };
    });

  let result: { ticketNumber: string; feesKept: number };
  try {
    result = await run();
  } catch (err) {
    // Two changes at the same moment can pick the same ticket number: try once more.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") result = await run();
    else throw err;
  }

  await audit({
    action: "WRITE",
    resourceType: "Setting",
    resourceId: def.id,
    actorId: g.session.userId,
    actorEmail: g.session.email,
    actorRole: g.session.role,
    classification: "INTERNAL",
    severity: def.unit === "gyd" ? "WARN" : "INFO",
    before: { value: beforeValue, confirmed: wasConfirmed },
    after: { value: body.value, confirmed },
    context: { reason: body.reason, setting: label, change: result.ticketNumber, feesKept: result.feesKept },
    ...networkContext(req),
    frameworks: ["AUDIT", "CHANGE"],
  });

  for (const path of ["/admin", "/admin/fees", "/admin/ratios", "/admin/subsidy", "/admin/compliance/changes", "/services"]) {
    revalidatePath(path);
  }
  revalidatePath("/services/[slug]", "page");

  return NextResponse.json({ ok: true, before: beforeValue, value: body.value, confirmed, change: result.ticketNumber, feesKept: result.feesKept });
}
