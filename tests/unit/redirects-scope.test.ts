import { describe, expect, it, vi } from "vitest";

// adoption.ts and subsidy-server.ts import Prisma: stub it so nothing connects.
vi.mock("@/lib/db", () => ({ prisma: {} }));

import { nextForHome, safeNext, withNext } from "@/lib/safe-next";
import { configuredOrigin, redirectLocation } from "@/lib/public-origin";
import {
  applicationScope,
  canAccessRegion,
  canActOnInspection,
  facilityScope,
  licenceScope,
} from "@/lib/scope";
import { adoptionScope, canStaffAccessRegion, staffRegionWhere } from "@/lib/adoption";
import { canDecideCase, subsidyScope } from "@/lib/subsidy-server";
import type { Role } from "@/lib/session";

describe("safe next= redirect validator", () => {
  it.each(["/parent", "/adoption/apply?type=foster", "/search?region=R4#top", "/a/b/c"])("accepts same-site path %s", (p) => {
    expect(safeNext(p)).toBe(p);
  });

  it.each([
    null,
    undefined,
    "",
    "parent",
    "//evil.example",
    "//evil.example/path",
    "/\\evil.example",
    "\\\\evil.example",
    "https://evil.example",
    "javascript:alert(1)",
    "/foo\\bar",
    "/foo\nbar",
    "/foo\u0000",
    "/" + "a".repeat(600),
  ])("rejects %j", (p) => {
    expect(safeNext(p as string | null | undefined)).toBeNull();
  });

  it("normalises dot segments without leaving the site", () => {
    expect(safeNext("/a/../b")).toBe("/b");
    expect(safeNext("/../../etc")).toBe("/etc");
  });

  it("sends non-parents home instead of to adoption pages", () => {
    expect(nextForHome("/adoption/apply", "/parent")).toBe("/adoption/apply");
    expect(nextForHome("/adoption/apply", "/regulator")).toBeNull();
    expect(nextForHome("/search", "/regulator")).toBe("/search");
    expect(nextForHome("//evil.example", "/parent")).toBeNull();
  });

  it("builds login links only with a valid return path", () => {
    expect(withNext("/login?role=PARENT", "/adoption/track")).toBe("/login?role=PARENT&next=%2Fadoption%2Ftrack");
    expect(withNext("/login", "//evil.example")).toBe("/login");
  });
});

describe("redirect location (no Host / x-forwarded-host trust)", () => {
  it("is relative when APP_URL is not set", () => {
    expect(redirectLocation("/login", "")).toBe("/login");
    expect(redirectLocation("/login?role=PARENT", undefined)).toBe("/login?role=PARENT");
  });

  it("uses the configured APP_URL origin when set", () => {
    expect(redirectLocation("/login", "https://portal.example.gy")).toBe("https://portal.example.gy/login");
    expect(redirectLocation("/login", "https://portal.example.gy/some/base/")).toBe("https://portal.example.gy/login");
  });

  it("never produces an off-site redirect", () => {
    expect(redirectLocation("//evil.example", "")).toBe("/");
    expect(redirectLocation("/\\evil.example", "")).toBe("/");
    expect(redirectLocation("https://evil.example", "")).toBe("/");
    expect(redirectLocation("//evil.example", "https://portal.example.gy")).toBe("https://portal.example.gy/");
  });

  it("ignores APP_URL values that are not http(s) URLs", () => {
    expect(configuredOrigin("not a url")).toBeNull();
    expect(configuredOrigin("javascript:alert(1)")).toBeNull();
    expect(configuredOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  });
});

describe("region scope helpers", () => {
  const s = (role: Role, regionIds: string[] = [], userId = "u1") => ({ role, regionIds, userId });
  const NOTHING = "__no_access__";

  it("canAccessRegion: admin all, staff only covered regions, public none", () => {
    expect(canAccessRegion(s("ADMIN"), "R9")).toBe(true);
    expect(canAccessRegion(s("REGULATOR", ["R4"]), "R4")).toBe(true);
    expect(canAccessRegion(s("REGULATOR", ["R4"]), "R1")).toBe(false);
    expect(canAccessRegion(s("INSPECTOR", ["R4", "R6"]), "R6")).toBe(true);
    expect(canAccessRegion(s("REGULATOR", []), "R4")).toBe(false);
    expect(canAccessRegion(s("REGULATOR", ["R4"]), null)).toBe(false);
    expect(canAccessRegion(s("APPLICANT"), "R4")).toBe(false);
    expect(canAccessRegion(s("PARENT"), "R4")).toBe(false);
  });

  it("applicationScope / facilityScope filter by role", () => {
    expect(applicationScope(s("ADMIN"))).toEqual({});
    expect(applicationScope(s("REGULATOR", ["R4"]))).toEqual({ regionId: { in: ["R4"] } });
    expect(applicationScope(s("APPLICANT", [], "p1"))).toEqual({ applicantId: "p1" });
    expect(applicationScope(s("PARENT"))).toEqual({ id: NOTHING });
    expect(facilityScope(s("INSPECTOR", ["R6"]))).toEqual({ regionId: { in: ["R6"] } });
    expect(facilityScope(s("APPLICANT", [], "p1"))).toEqual({ ownerId: "p1" });
    expect(licenceScope(s("ADMIN"))).toEqual({});
    expect(licenceScope(s("PARENT"))).toEqual({ facility: { id: NOTHING } });
  });

  it("canActOnInspection: inspectors only on their own assessments in region", () => {
    const insp = { inspectorId: "i1", application: { regionId: "R4" } };
    expect(canActOnInspection(s("INSPECTOR", ["R4"], "i1"), insp)).toBe(true);
    expect(canActOnInspection(s("INSPECTOR", ["R4"], "i2"), insp)).toBe(false);
    expect(canActOnInspection(s("INSPECTOR", ["R6"], "i1"), insp)).toBe(false);
    expect(canActOnInspection(s("REGULATOR", ["R4"]), insp)).toBe(true);
    expect(canActOnInspection(s("REGULATOR", ["R1"]), insp)).toBe(false);
    expect(canActOnInspection(s("ADMIN"), insp)).toBe(true);
  });

  it("adoption, referral and protection records: officers in region, parents only their own, inspectors none", () => {
    expect(staffRegionWhere(s("ADMIN"))).toEqual({});
    expect(staffRegionWhere(s("REGULATOR", ["R4"]))).toEqual({ regionId: { in: ["R4"] } });
    expect(staffRegionWhere(s("INSPECTOR", ["R4"]))).toEqual({ regionId: NOTHING });
    expect(staffRegionWhere(s("APPLICANT"))).toEqual({ regionId: NOTHING });
    expect(adoptionScope(s("PARENT", [], "p9"))).toEqual({ applicantUserId: "p9" });
    expect(canStaffAccessRegion(s("REGULATOR", ["R4"]), "R4")).toBe(true);
    expect(canStaffAccessRegion(s("REGULATOR", ["R4"]), "R5")).toBe(false);
    expect(canStaffAccessRegion(s("INSPECTOR", ["R4"]), "R4")).toBe(false);
    expect(canStaffAccessRegion(s("PARENT"), "R4")).toBe(false);
  });

  it("subsidy cases: by the chosen centre's region; inspectors none", () => {
    expect(subsidyScope(s("REGULATOR", ["R4"]))).toEqual({ chosenFacility: { regionId: { in: ["R4"] } } });
    expect(subsidyScope(s("PARENT", [], "p1"))).toEqual({ applicantId: "p1" });
    expect(subsidyScope(s("INSPECTOR", ["R4"]))).toEqual({ id: NOTHING });
    expect(canDecideCase(s("REGULATOR", ["R4"]), "R4")).toBe(true);
    expect(canDecideCase(s("REGULATOR", ["R4"]), "R3")).toBe(false);
    expect(canDecideCase(s("INSPECTOR", ["R4"]), "R4")).toBe(false);
    expect(canDecideCase(s("ADMIN"), null)).toBe(true);
  });
});
