import { beforeEach, describe, expect, it, vi } from "vitest";

// Licence issue gate (every required document accepted, fee paid) and the
// licence fee payment rules. Prisma, config, audit and the session are stubbed.

const db = vi.hoisted(() => ({
  application: { findUnique: vi.fn(), findFirst: vi.fn() },
  $transaction: vi.fn(),
}));
const tx = vi.hoisted(() => ({
  application: { updateMany: vi.fn() },
  license: { update: vi.fn() },
  applicationEvent: { create: vi.fn() },
}));
const guard = vi.hoisted(() => ({ role: "APPLICANT" as string }));

vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/config", () => ({
  getConfigNumber: vi.fn(async (_s: string, key: string) => (key === "VALIDITY_MONTHS" ? 12 : 3)),
  getLicenceFee: vi.fn(async () => 25000),
}));
vi.mock("@/lib/compliance/audit", () => ({ audit: vi.fn(), networkContext: () => ({}) }));
vi.mock("@/lib/session", async () => {
  const { NextResponse } = await import("next/server");
  return {
    requireRole: vi.fn(async (allowed: readonly string[]) =>
      allowed.includes(guard.role)
        ? { ok: true, session: { userId: "owner1", email: "p@demo.gov", role: guard.role, regionIds: [] } }
        : { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
    ),
  };
});

import { requiredDocs } from "@/lib/documents";
import { feeState, issueBlockers, issueLicence, LicensingError, unacceptedRequiredDocs } from "@/lib/licensing";
import { POST as pay } from "@/app/api/applications/[id]/pay/route";
import { POST as schedule } from "@/app/api/applications/[id]/inspect/route";

const T0 = new Date("2026-12-01T10:00:00Z");
const allAccepted = (type = "DAY_CARE") =>
  requiredDocs(type).map((d) => ({ kind: d.code, status: "ACCEPTED", uploadedAt: T0 }));

function appRow(over: Record<string, unknown> = {}) {
  return {
    id: "app1",
    status: "ASSESSMENT_COMPLETE",
    licenseType: "DAY_CARE",
    regionId: "R4",
    applicantId: "owner1",
    feeAmount: null as number | null,
    feePaidAt: null as Date | null,
    license: null as null | Record<string, unknown>,
    documents: allAccepted(),
    inspections: [{ outcome: "PASSED", completedAt: T0 }],
    ...over,
  };
}

const req = (body?: unknown) =>
  new Request("http://localhost/api/x", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }) as never;
const ctx = { params: { id: "app1" } };

beforeEach(() => {
  vi.clearAllMocks();
  guard.role = "APPLICANT";
  db.$transaction.mockImplementation(async (fn: (t: typeof tx) => unknown) => fn(tx));
  tx.application.updateMany.mockResolvedValue({ count: 1 });
});

describe("required documents", () => {
  it("is clear when every required document is accepted", () => {
    expect(unacceptedRequiredDocs("DAY_CARE", allAccepted())).toEqual([]);
  });

  it("lists missing, pending and returned documents by name", () => {
    const docs = allAccepted();
    docs[0].status = "PENDING";
    docs[1].status = "REJECTED";
    const out = unacceptedRequiredDocs("DAY_CARE", docs.slice(0, -1));
    const kinds = requiredDocs("DAY_CARE");
    expect(out).toEqual([kinds[0].label, kinds[1].label, kinds[kinds.length - 1].label]);
  });

  it("goes by the latest upload of each kind", () => {
    const first = requiredDocs("DAY_CARE")[0];
    const later = new Date(T0.getTime() + 60_000);
    // A newer file waiting for review replaces an accepted one.
    expect(unacceptedRequiredDocs("DAY_CARE", [...allAccepted(), { kind: first.code, status: "PENDING", uploadedAt: later }])).toEqual([first.label]);
    // A newer accepted file replaces a returned one.
    const docs = allAccepted().map((d) => (d.kind === first.code ? { ...d, status: "REJECTED" } : d));
    expect(unacceptedRequiredDocs("DAY_CARE", [...docs, { kind: first.code, status: "ACCEPTED", uploadedAt: later }])).toEqual([]);
  });
});

describe("licence fee state", () => {
  const base = { feePaidAt: null, license: null, latestOutcome: "PASSED" };
  it("is payable at assessment complete or compliance notice", () => {
    expect(feeState({ ...base, status: "ASSESSMENT_COMPLETE" })).toBe("DUE");
    expect(feeState({ ...base, status: "COMPLIANCE_NOTICE", latestOutcome: "PASSED_WITH_DEFICIENCIES" })).toBe("DUE");
  });
  it("is not payable before the assessment or after a failed one", () => {
    expect(feeState({ ...base, status: "REGISTERED", latestOutcome: null })).toBe("NOT_YET");
    expect(feeState({ ...base, status: "SUBMITTED", latestOutcome: null })).toBe("NOT_YET");
    expect(feeState({ ...base, status: "COMPLIANCE_NOTICE", latestOutcome: "FAILED" })).toBe("NOT_YET");
  });
  it("counts a fee paid on the application or the licence", () => {
    expect(feeState({ ...base, status: "ASSESSMENT_COMPLETE", feePaidAt: T0 })).toBe("PAID");
    expect(feeState({ ...base, status: "PROVISIONAL", license: { feePaidAt: T0, status: "ACTIVE" } })).toBe("PAID");
  });
  it("keeps an unpaid issued licence payable, except when revoked", () => {
    expect(feeState({ ...base, status: "LICENSED", license: { feePaidAt: null, status: "ACTIVE" } })).toBe("DUE");
    expect(feeState({ ...base, status: "REVOKED", license: { feePaidAt: null, status: "REVOKED" } })).toBe("NOT_DUE");
  });
});

describe("issue blockers", () => {
  it("names the documents and the fee in plain words", () => {
    const docs = allAccepted();
    docs[0].status = "PENDING";
    docs[1].status = "PENDING";
    const out = issueBlockers({ status: "ASSESSMENT_COMPLETE", licenseType: "DAY_CARE", documents: docs, feePaidAt: null, license: null });
    expect(out[0]).toMatch(/^2 documents are not yet accepted: /);
    expect(out[1]).toBe("The licence fee has not been paid.");
  });
  it("uses the singular for one document", () => {
    const docs = allAccepted();
    docs[0].status = "PENDING";
    const out = issueBlockers({ status: "ASSESSMENT_COMPLETE", licenseType: "DAY_CARE", documents: docs, feePaidAt: T0 });
    expect(out).toEqual([`1 document is not yet accepted: ${requiredDocs("DAY_CARE")[0].label}.`]);
  });
});

describe("issueLicence gate", () => {
  it("refuses a full licence while a document is not accepted", async () => {
    const docs = allAccepted();
    docs[2].status = "PENDING";
    db.application.findUnique.mockResolvedValue(appRow({ documents: docs, feePaidAt: T0 }));
    const err = await issueLicence("app1", "FULL", "officer1").catch((e) => e);
    expect(err).toBeInstanceOf(LicensingError);
    expect(err.status).toBe(400);
    expect(err.message).toMatch(/document is not yet accepted/);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("refuses a provisional licence before the fee is paid", async () => {
    db.application.findUnique.mockResolvedValue(appRow({ status: "COMPLIANCE_NOTICE" }));
    const err = await issueLicence("app1", "PROVISIONAL", "officer1").catch((e) => e);
    expect(err.status).toBe(400);
    expect(err.message).toBe("The licence fee has not been paid.");
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("issues when documents are accepted and the fee is paid", async () => {
    db.application.findUnique.mockResolvedValue(appRow({ feePaidAt: T0, feeAmount: 25000 }));
    db.$transaction.mockResolvedValue({ licenseNumber: "CPA-DC-R4-000001" });
    await expect(issueLicence("app1", "FULL", "officer1")).resolves.toMatchObject({ licenseNumber: "CPA-DC-R4-000001" });
  });

  it("does not ask again for a fee paid at provisional issue", async () => {
    db.application.findUnique.mockResolvedValue(
      appRow({ license: { id: "lic1", provisional: true, feeAmount: 25000, feePaidAt: T0, status: "ACTIVE" } })
    );
    db.$transaction.mockResolvedValue({ licenseNumber: "CPA-DC-R4-000001", upgraded: true });
    await expect(issueLicence("app1", "FULL", "officer1")).resolves.toMatchObject({ upgraded: true });
  });
});

describe("issueLicence copies the fee onto the licence", () => {
  function issueTx() {
    return {
      facility: { create: vi.fn(async () => ({ id: "fac1" })), update: vi.fn() },
      license: {
        create: vi.fn(async (_args: { data: Record<string, unknown> }) => ({})),
        update: vi.fn(async (_args: { data: Record<string, unknown> }) => ({ licenseNumber: "CPA-DC-R4-000007" })),
      },
      application: { update: vi.fn(async (_args: { data: Record<string, unknown> }) => ({})) },
      $queryRaw: vi.fn(async () => [{ lastValue: 7 }]),
    };
  }
  const base = {
    centerName: "Test Centre", addressLine1: "Lot 1", addressLine2: null, city: "Georgetown", state: "", zip: "", county: "",
    proposedCapacity: 20, proposedAges: "", contactPhone: null, contactEmail: null, facilityId: null,
  };

  it("new licence: fee amount and paid date from the application", async () => {
    const t = issueTx();
    db.$transaction.mockImplementation(async (fn: (x: typeof t) => unknown) => fn(t));
    db.application.findUnique.mockResolvedValue(appRow({ ...base, feeAmount: 30000, feePaidAt: T0 }));
    await issueLicence("app1", "FULL", "officer1");
    expect(t.license.create.mock.calls[0][0].data).toMatchObject({ feeAmount: 30000, feePaidAt: T0, provisional: false });
    expect(t.application.update.mock.calls[0][0].data).toMatchObject({ status: "LICENSED", feeAmount: 30000, feePaidAt: T0 });
  });

  it("upgrade: keeps the paid date from the provisional licence", async () => {
    const t = issueTx();
    db.$transaction.mockImplementation(async (fn: (x: typeof t) => unknown) => fn(t));
    db.application.findUnique.mockResolvedValue(
      appRow({ ...base, facilityId: "fac1", license: { id: "lic1", provisional: true, feeAmount: 25000, feePaidAt: T0, status: "ACTIVE" } })
    );
    const out = await issueLicence("app1", "FULL", "officer1");
    expect(out.upgraded).toBe(true);
    expect(t.license.update.mock.calls[0][0].data).toMatchObject({ provisional: false, feePaidAt: T0 });
    expect(t.license.create).not.toHaveBeenCalled();
  });
});

describe("POST /api/applications/[id]/pay", () => {
  it("refuses roles other than the provider", async () => {
    guard.role = "PARENT";
    expect((await pay(req(), ctx)).status).toBe(403);
  });

  it("answers 404 for another provider's application", async () => {
    db.application.findFirst.mockResolvedValue(null);
    expect((await pay(req(), ctx)).status).toBe(404);
    expect(db.application.findFirst.mock.calls[0][0].where).toMatchObject({ id: "app1", applicantId: "owner1" });
  });

  it("refuses payment before the assessment is complete", async () => {
    db.application.findFirst.mockResolvedValue(appRow({ status: "REGISTERED", inspections: [] }));
    const res = await pay(req(), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/once the assessment is complete/);
  });

  it("refuses a second payment", async () => {
    db.application.findFirst.mockResolvedValue(appRow({ feePaidAt: T0 }));
    const res = await pay(req(), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/already been paid/);
  });

  it("refuses a second payment that races the first", async () => {
    db.application.findFirst.mockResolvedValue(appRow());
    tx.application.updateMany.mockResolvedValue({ count: 0 });
    expect((await pay(req(), ctx)).status).toBe(400);
    expect(tx.applicationEvent.create).not.toHaveBeenCalled();
  });

  it("records the fee from admin config at assessment complete", async () => {
    db.application.findFirst.mockResolvedValue(appRow());
    const res = await pay(req(), ctx);
    expect(res.status).toBe(200);
    const data = tx.application.updateMany.mock.calls[0][0].data;
    expect(data.feeAmount).toBe(25000);
    expect(data.feePaidAt).toBeInstanceOf(Date);
    expect(tx.license.update).not.toHaveBeenCalled();
  });

  it("still takes the fee on an issued licence that is unpaid", async () => {
    db.application.findFirst.mockResolvedValue(
      appRow({ status: "LICENSED", license: { id: "lic1", feeAmount: 15000, feePaidAt: null, status: "ACTIVE" } })
    );
    expect((await pay(req(), ctx)).status).toBe(200);
    expect(tx.application.updateMany.mock.calls[0][0].data.feeAmount).toBe(15000);
    expect(tx.license.update).toHaveBeenCalled();
  });
});

describe("POST /api/applications/[id]/inspect", () => {
  it("refuses an assessment date in the past", async () => {
    guard.role = "REGULATOR";
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    const res = await schedule(req({ scheduledFor: yesterday }), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("The assessment date cannot be in the past");
    expect(db.application.findUnique).not.toHaveBeenCalled();
  });
});
