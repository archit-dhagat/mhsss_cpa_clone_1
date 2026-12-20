import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionPayload } from "@/lib/session";

// The route's collaborators are stubbed: no database, no cookies.
const db = vi.hoisted(() => ({
  applicationDraft: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
    deleteMany: vi.fn(),
  },
}));
const auth = vi.hoisted(() => ({ session: null as SessionPayload | null }));
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/compliance/audit", () => ({ audit: vi.fn(), networkContext: () => ({ ipAddress: null, userAgent: null }) }));
vi.mock("@/lib/session", async () => {
  const { NextResponse } = await import("next/server");
  return {
    requireRole: async (allowed: readonly string[]) => {
      const s = auth.session;
      if (!s) return { ok: false, response: NextResponse.json({ error: "Unauthenticated" }, { status: 401 }) };
      if (!allowed.includes(s.role)) return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
      return { ok: true, session: s };
    },
  };
});

import { NextRequest } from "next/server";
import { DELETE, GET, PUT } from "@/app/api/drafts/[kind]/route";
import { canHoldDraft, clampStep, MAX_DRAFT_BYTES, parseDraftBody, parseDraftKind } from "@/lib/drafts";

const parent = (userId = "parent-1"): SessionPayload => ({
  userId,
  email: `${userId}@demo.gov`,
  name: "Test Parent",
  role: "PARENT",
  regionId: null,
  regionIds: [],
});
const provider: SessionPayload = { ...parent("provider-1"), role: "APPLICANT" };

const req = (kind: string, method: string, body?: unknown) =>
  new NextRequest(`http://localhost/api/drafts/${kind}`, {
    method,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });

describe("draft rules", () => {
  it("knows the three kinds, case-insensitively", () => {
    expect(parseDraftKind("adoption")).toBe("ADOPTION");
    expect(parseDraftKind("LICENCE")).toBe("LICENCE");
    expect(parseDraftKind("Subsidy")).toBe("SUBSIDY");
    expect(parseDraftKind("caps")).toBeNull();
    expect(parseDraftKind("")).toBeNull();
  });

  it("matches each form's submit roles", () => {
    expect(canHoldDraft("APPLICANT", "LICENCE")).toBe(true);
    expect(canHoldDraft("PARENT", "LICENCE")).toBe(false);
    expect(canHoldDraft("PARENT", "ADOPTION")).toBe(true);
    expect(canHoldDraft("PARENT", "SUBSIDY")).toBe(true);
    expect(canHoldDraft("APPLICANT", "SUBSIDY")).toBe(false);
    expect(canHoldDraft("REGULATOR", "ADOPTION")).toBe(false);
    expect(canHoldDraft("INSPECTOR", "LICENCE")).toBe(false);
  });

  it("accepts a step in range and an object of answers", () => {
    const r = parseDraftBody(JSON.stringify({ step: 6, data: { a: 1 } }), "ADOPTION");
    expect(r).toEqual({ ok: true, body: { step: 6, data: { a: 1 } } });
  });

  it.each([
    ["not json", "{"],
    ["array", "[]"],
    ["step too high", JSON.stringify({ step: 7, data: {} })],
    ["negative step", JSON.stringify({ step: -1, data: {} })],
    ["fractional step", JSON.stringify({ step: 1.5, data: {} })],
    ["string step", JSON.stringify({ step: "1", data: {} })],
    ["data not an object", JSON.stringify({ step: 0, data: [1] })],
    ["data missing", JSON.stringify({ step: 0 })],
  ])("rejects %s", (_name, raw) => {
    const r = parseDraftBody(raw, "ADOPTION");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(400);
  });

  it("caps the size before parsing", () => {
    const big = JSON.stringify({ step: 0, data: { x: "a".repeat(MAX_DRAFT_BYTES) } });
    const r = parseDraftBody(big, "SUBSIDY");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(413);
  });

  it("clamps a saved step to the wizard", () => {
    expect(clampStep(99, "SUBSIDY")).toBe(4);
    expect(clampStep(-3, "LICENCE")).toBe(0);
    expect(clampStep("2", "LICENCE")).toBe(0);
  });
});

describe("drafts API ownership", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.session = null;
  });

  it("needs a session", async () => {
    const res = await GET(req("adoption", "GET"), { params: { kind: "adoption" } });
    expect(res.status).toBe(401);
  });

  it("refuses a role that cannot hold the kind", async () => {
    auth.session = provider;
    const res = await GET(req("adoption", "GET"), { params: { kind: "adoption" } });
    expect(res.status).toBe(403);
    expect(db.applicationDraft.findUnique).not.toHaveBeenCalled();
  });

  it("404s an unknown kind", async () => {
    auth.session = parent();
    const res = await GET(req("other", "GET"), { params: { kind: "other" } });
    expect(res.status).toBe(404);
  });

  it("reads only the session user's draft", async () => {
    auth.session = parent("parent-2");
    db.applicationDraft.findUnique.mockResolvedValue(null);
    const res = await GET(req("adoption", "GET"), { params: { kind: "adoption" } });
    expect(res.status).toBe(204);
    expect(db.applicationDraft.findUnique.mock.calls[0][0].where).toEqual({
      userId_kind: { userId: "parent-2", kind: "ADOPTION" },
    });
  });

  it("saves under the session user even when the body names another", async () => {
    auth.session = parent("parent-1");
    db.applicationDraft.findUnique.mockResolvedValue({ id: "d1" });
    db.applicationDraft.upsert.mockResolvedValue({ id: "d1", updatedAt: new Date() });
    const res = await PUT(req("subsidy", "PUT", { step: 2, data: { phone: "600" }, userId: "parent-9" }), {
      params: { kind: "subsidy" },
    });
    expect(res.status).toBe(200);
    const arg = db.applicationDraft.upsert.mock.calls[0][0];
    expect(arg.where).toEqual({ userId_kind: { userId: "parent-1", kind: "SUBSIDY" } });
    expect(arg.create.userId).toBe("parent-1");
    expect(arg.create.data).toEqual({ phone: "600" });
  });

  it("rejects a bad body without writing", async () => {
    auth.session = parent();
    const res = await PUT(req("subsidy", "PUT", { step: 9, data: {} }), { params: { kind: "subsidy" } });
    expect(res.status).toBe(400);
    expect(db.applicationDraft.upsert).not.toHaveBeenCalled();
  });

  it("deletes only the session user's draft", async () => {
    auth.session = provider;
    db.applicationDraft.deleteMany.mockResolvedValue({ count: 1 });
    const res = await DELETE(req("licence", "DELETE"), { params: { kind: "licence" } });
    expect(res.status).toBe(200);
    expect(db.applicationDraft.deleteMany.mock.calls[0][0].where).toEqual({ userId: "provider-1", kind: "LICENCE" });
  });
});
