import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// The logout route destroys the session through next/headers, which only
// works inside a request. Stub it so the handler can run here.
const { destroySession } = vi.hoisted(() => ({ destroySession: vi.fn(async () => {}) }));
vi.mock("@/lib/session", () => ({ destroySession }));

import { homeFor, ROLE_HOME, toPublicAccount } from "@/lib/roles";
import { isCrossSiteRequest } from "@/lib/same-origin";
import { GET, POST } from "@/app/api/auth/logout/route";

describe("role -> dashboard map", () => {
  it("sends each role to its own portal", () => {
    expect(ROLE_HOME).toEqual({
      APPLICANT: "/applicant",
      REGULATOR: "/regulator",
      INSPECTOR: "/inspector",
      PARENT: "/parent",
      ADMIN: "/regulator",
    });
  });
  it.each(["", "SUPERUSER", "__proto__", "constructor", "toString"])("falls back to / for unknown role %j", (r) => {
    expect(homeFor(r)).toBe("/");
  });
});

describe("public account summary", () => {
  it("keeps only display fields", () => {
    const a = toPublicAccount({ name: "Priya  Persaud", role: "PARENT" });
    expect(a).toEqual({ firstName: "Priya", initials: "PP", roleLabel: "Parent / guardian", homeHref: "/parent" });
    const leaky = { name: "Ann Lee", role: "ADMIN" as const, userId: "u1", email: "a@b.c" };
    expect(Object.keys(toPublicAccount(leaky)).sort()).toEqual(["firstName", "homeHref", "initials", "roleLabel"]);
  });
  it("handles single and empty names", () => {
    expect(toPublicAccount({ name: "Mona", role: "APPLICANT" }).initials).toBe("M");
    expect(toPublicAccount({ name: "  ", role: "INSPECTOR" })).toMatchObject({ firstName: "Account", initials: "?" });
  });
});

describe("cross-site request check", () => {
  const host = "localhost:4000";
  it("allows same-origin browser posts and non-browser clients", () => {
    expect(isCrossSiteRequest({ origin: "http://localhost:4000", secFetchSite: "same-origin", host }, "")).toBe(false);
    expect(isCrossSiteRequest({ origin: null, secFetchSite: null, host }, "")).toBe(false);
  });
  it("refuses other origins", () => {
    expect(isCrossSiteRequest({ origin: "https://evil.example", secFetchSite: null, host }, "")).toBe(true);
    expect(isCrossSiteRequest({ origin: null, secFetchSite: "cross-site", host }, "")).toBe(true);
    expect(isCrossSiteRequest({ origin: "null", secFetchSite: null, host }, "")).toBe(true);
  });
  it("accepts the configured public origin behind a proxy", () => {
    const o = { origin: "https://childcare.example.gov.gy", secFetchSite: "same-origin", host: "app:3000" };
    expect(isCrossSiteRequest(o, "https://childcare.example.gov.gy")).toBe(false);
    expect(isCrossSiteRequest(o, "")).toBe(true);
  });
});

describe("sign-out route", () => {
  const req = (url: string, headers: Record<string, string> = {}) =>
    new NextRequest(new URL(url, "http://localhost:4000"), { method: "POST", headers: { host: "localhost:4000", ...headers } });

  it("answers GET with 405 and does not sign out", async () => {
    destroySession.mockClear();
    const res = GET();
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("POST");
    expect(destroySession).not.toHaveBeenCalled();
  });
  it("refuses a cross-site POST", async () => {
    destroySession.mockClear();
    const res = await POST(req("/api/auth/logout", { origin: "https://evil.example", "sec-fetch-site": "cross-site" }));
    expect(res.status).toBe(403);
    expect(destroySession).not.toHaveBeenCalled();
  });
  it("signs out and redirects only to a same-site path", async () => {
    const ok = await POST(req("/api/auth/logout?to=%2Fsearch", { origin: "http://localhost:4000" }));
    expect(ok.status).toBe(303);
    expect(ok.headers.get("location")).toBe("/search");
    for (const to of ["//evil.example", "https://evil.example", "/\\evil.example"]) {
      const r = await POST(req(`/api/auth/logout?to=${encodeURIComponent(to)}`));
      expect(r.headers.get("location")).toBe("/login");
    }
  });
});
