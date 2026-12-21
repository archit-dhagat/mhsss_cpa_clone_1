import { beforeEach, describe, expect, it, vi } from "vitest";

// PUT /api/admin/settings: admin only, validated, audited, filed in Change control,
// and a fee change never reaches applications already submitted.

const tx = vi.hoisted(() => ({
  application: { updateMany: vi.fn() },
  stateConfig: { upsert: vi.fn(), deleteMany: vi.fn() },
  changeRequest: { findMany: vi.fn(), create: vi.fn() },
}));
const db = vi.hoisted(() => ({
  tenant: { findFirst: vi.fn() },
  stateConfig: { findFirst: vi.fn() },
  $transaction: vi.fn(),
}));
const guard = vi.hoisted(() => ({ role: "ADMIN" as string }));
const auditFn = vi.hoisted(() => vi.fn());

vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/compliance/audit", () => ({ audit: auditFn, networkContext: () => ({}) }));
vi.mock("@/lib/session", async () => {
  const { NextResponse } = await import("next/server");
  return {
    requireRole: vi.fn(async (allowed: readonly string[]) =>
      allowed.includes(guard.role)
        ? { ok: true, session: { userId: "u1", email: "admin@demo.gov", role: guard.role, regionIds: [] } }
        : { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
    ),
  };
});

import { PUT } from "@/app/api/admin/settings/route";

const put = (body: unknown) =>
  PUT(
    new Request("http://localhost/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }) as never
  );

const FEE = { id: "FEE.LICENCE_FEE_DAY_CARE", value: 18000, reason: "Fee review agreed" };

beforeEach(() => {
  vi.clearAllMocks();
  guard.role = "ADMIN";
  db.tenant.findFirst.mockResolvedValue({ id: "t1" });
  db.stateConfig.findFirst.mockImplementation(async ({ where }: { where: { domain: string; key: string } }) => {
    if (where.domain === "FEE") return { value: "15000" };
    if (where.domain === "RATIO") return { value: JSON.stringify({ ratio: "1:4", maxGroup: 12, toConfirm: true }) };
    return null;
  });
  db.$transaction.mockImplementation(async (fn: (t: typeof tx) => unknown) => fn(tx));
  tx.application.updateMany.mockResolvedValue({ count: 2 });
  tx.changeRequest.findMany.mockResolvedValue([{ ticketNumber: "CHG-2026-0064" }, { ticketNumber: "CHG-2026-0042" }]);
});

describe("PUT /api/admin/settings", () => {
  it("refuses anyone but the administrator", async () => {
    for (const role of ["REGULATOR", "INSPECTOR", "APPLICANT", "PARENT"]) {
      guard.role = role;
      expect((await put(FEE)).status).toBe(403);
    }
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(auditFn).not.toHaveBeenCalled();
  });

  it("refuses bad input with 400 and writes nothing", async () => {
    const bad = [
      { ...FEE, id: "FEE.NOPE" },
      { ...FEE, value: -5 },
      { ...FEE, value: 2.5 },
      { ...FEE, value: "18000" },
      { ...FEE, reason: "" },
      { id: FEE.id, value: FEE.value },
      { ...FEE, value: 15000 },
    ];
    for (const body of bad) expect((await put(body)).status, JSON.stringify(body)).toBe(400);
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(auditFn).not.toHaveBeenCalled();
  });

  it("changes a fee: keeps the old fee on submitted unpaid applications, files a change and audits it", async () => {
    const res = await put(FEE);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, before: 15000, value: 18000, change: "CHG-2026-0065", feesKept: 2 });

    expect(tx.application.updateMany).toHaveBeenCalledWith({
      where: { licenseType: { in: ["DAY_CARE", "CCLC"] }, submittedAt: { not: null }, feeAmount: null, feePaidAt: null },
      data: { feeAmount: 15000 },
    });
    expect(tx.stateConfig.upsert.mock.calls[0][0]).toMatchObject({
      where: { tenantId_domain_key: { tenantId: "t1", domain: "FEE", key: "LICENCE_FEE_DAY_CARE" } },
      update: { value: "18000" },
    });
    expect(tx.changeRequest.create.mock.calls[0][0].data).toMatchObject({
      ticketNumber: "CHG-2026-0065",
      category: "CONFIG",
      status: "DEPLOYED",
      requestedBy: "admin@demo.gov",
      scopeFinancial: true,
    });
    expect(auditFn).toHaveBeenCalledTimes(1);
    expect(auditFn.mock.calls[0][0]).toMatchObject({
      action: "WRITE",
      resourceType: "Setting",
      resourceId: "FEE.LICENCE_FEE_DAY_CARE",
      before: { value: 15000 },
      after: { value: 18000 },
      context: { reason: "Fee review agreed", change: "CHG-2026-0065", feesKept: 2 },
    });
  });

  it("confirms a ratio without changing it, and keeps the group size", async () => {
    const res = await put({ id: "RATIO.UNDER_1.ratio", value: 4, reason: "Confirmed by the CPA", confirmed: true });
    expect(res.status).toBe(200);
    expect(tx.application.updateMany).not.toHaveBeenCalled();
    expect(JSON.parse(tx.stateConfig.upsert.mock.calls[0][0].update.value)).toEqual({ ratio: "1:4", maxGroup: 12, toConfirm: false });
    expect(tx.stateConfig.upsert.mock.calls[1][0].create).toMatchObject({ domain: "CONFIRMED", key: "RATIO.UNDER_1.ratio", value: "true" });
  });

  it("does not snapshot fees for a non-fee setting", async () => {
    expect((await put({ id: "LICENCE.VALIDITY_MONTHS", value: 24, reason: "Longer licences" })).status).toBe(200);
    expect(tx.application.updateMany).not.toHaveBeenCalled();
  });
});
