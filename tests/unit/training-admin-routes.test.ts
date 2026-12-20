import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The admin sync route must turn provider problems into a JSON message, never a crash.

const db = vi.hoisted(() => ({
  trainingSyncRun: { create: vi.fn() },
  centreStaff: { findMany: vi.fn() },
  trainingCourse: { findMany: vi.fn() },
  $transaction: vi.fn(),
}));
const guard = vi.hoisted(() => ({ role: "ADMIN" as string }));

vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/compliance/audit", () => ({ audit: vi.fn(), networkContext: () => ({}) }));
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

import { POST as sync } from "@/app/api/admin/training/sync/route";
import { POST as importCsv } from "@/app/api/admin/training/import/route";

const req = (body?: unknown) =>
  new Request("http://localhost/api/admin/training/x", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }) as never;

const saved = process.env.TRAINING_PROVIDER;
beforeEach(() => {
  guard.role = "ADMIN";
  vi.clearAllMocks();
});
afterEach(() => {
  if (saved === undefined) delete process.env.TRAINING_PROVIDER;
  else process.env.TRAINING_PROVIDER = saved;
});

describe("POST /api/admin/training/sync", () => {
  it("refuses non-admins", async () => {
    guard.role = "REGULATOR";
    expect((await sync(req())).status).toBe(403);
  });

  it("returns 503 with a message when the Coursera API is not configured", async () => {
    process.env.TRAINING_PROVIDER = "coursera-api";
    const res = await sync(req());
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/not configured/i);
  });

  it("returns 503 for an unknown provider setting", async () => {
    process.env.TRAINING_PROVIDER = "blackboard";
    const res = await sync(req());
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/Unknown TRAINING_PROVIDER/);
  });

  it("points to the CSV import when the provider is csv", async () => {
    process.env.TRAINING_PROVIDER = "csv";
    expect((await sync(req())).status).toBe(409);
  });

  it("records a failed run and returns 502 when the provider cannot be read", async () => {
    process.env.TRAINING_PROVIDER = "mock";
    db.centreStaff.findMany.mockRejectedValueOnce(new Error("connection reset"));
    db.trainingCourse.findMany.mockResolvedValueOnce([]);
    const res = await sync(req());
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/connection reset/);
    expect(db.trainingSyncRun.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ mode: "MOCK", error: "connection reset" }),
    });
  });
});

describe("POST /api/admin/training/import", () => {
  it("rejects a file with line errors and writes nothing", async () => {
    const res = await importCsv(req({ csv: "External Id,Content Id,Overall Progress\ncpa-1,abc,150\n" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.errors[0]).toMatchObject({ line: 2, field: "Overall Progress" });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("rejects an empty body", async () => {
    expect((await importCsv(req({ csv: "" }))).status).toBe(400);
    expect((await importCsv(req())).status).toBe(400);
  });
});
