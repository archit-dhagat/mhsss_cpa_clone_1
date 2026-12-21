import { describe, expect, it } from "vitest";
import {
  CENTRE_FILTERS,
  countCentresByFilter,
  currentLicence,
  matchesCentreFilter,
  parseCentreFilter,
  type CentreFilter,
  type CentreLike,
} from "@/lib/centre-filters";

const now = new Date("2026-12-21T12:00:00Z");
const inDays = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

const lic = (over: Partial<NonNullable<CentreLike["licence"]>> = {}) => ({
  status: "ACTIVE",
  provisional: false,
  expiresAt: inDays(200),
  feePaidAt: inDays(-10) as Date | null,
  ...over,
});

const samples: Record<string, CentreLike> = {
  noLicence: { status: "PENDING", licence: null },
  fullLong: { status: "ACTIVE", licence: lic() },
  fullSoon: { status: "ACTIVE", licence: lic({ expiresAt: inDays(30) }) },
  provisional: { status: "ACTIVE", licence: lic({ provisional: true, expiresAt: inDays(60) }) },
  unpaid: { status: "ACTIVE", licence: lic({ feePaidAt: null }) },
  revokedUnpaid: { status: "CLOSED", licence: lic({ status: "REVOKED", feePaidAt: null }) },
  suspended: { status: "SUSPENDED", licence: lic() },
};

const match = (key: keyof typeof samples, f: CentreFilter) => matchesCentreFilter(samples[key], f, now);

describe("matchesCentreFilter", () => {
  it("all matches every centre", () => {
    for (const k of Object.keys(samples)) expect(match(k, "all")).toBe(true);
  });

  it("licensed means an ACTIVE licence, full or provisional (as centre-counts)", () => {
    expect(match("fullLong", "licensed")).toBe(true);
    expect(match("provisional", "licensed")).toBe(true);
    expect(match("revokedUnpaid", "licensed")).toBe(false);
    expect(match("noLicence", "licensed")).toBe(false);
  });

  it("provisional means an ACTIVE provisional licence", () => {
    expect(match("provisional", "provisional")).toBe(true);
    expect(match("fullLong", "provisional")).toBe(false);
    expect(matchesCentreFilter({ status: "ACTIVE", licence: lic({ status: "REVOKED", provisional: true }) }, "provisional", now)).toBe(false);
  });

  it("expiring is within 90 days: 30 days yes, 200 days no, revoked no", () => {
    expect(match("fullSoon", "expiring")).toBe(true);
    expect(match("fullLong", "expiring")).toBe(false);
    expect(matchesCentreFilter({ status: "ACTIVE", licence: lic({ status: "REVOKED", expiresAt: inDays(10) }) }, "expiring", now)).toBe(false);
  });

  it("unpaid skips revoked licences and centres without a licence", () => {
    expect(match("unpaid", "unpaid")).toBe(true);
    expect(match("revokedUnpaid", "unpaid")).toBe(false);
    expect(match("fullLong", "unpaid")).toBe(false);
    expect(match("noLicence", "unpaid")).toBe(false);
  });

  it("suspended covers suspended and closed centres", () => {
    expect(match("suspended", "suspended")).toBe(true);
    expect(match("revokedUnpaid", "suspended")).toBe(true);
    expect(match("fullLong", "suspended")).toBe(false);
  });

  it("none means no licence at all", () => {
    expect(match("noLicence", "none")).toBe(true);
    expect(match("revokedUnpaid", "none")).toBe(false);
  });
});

describe("countCentresByFilter", () => {
  it("counts each filter", () => {
    const c = countCentresByFilter(Object.values(samples), now);
    expect(c).toEqual({ all: 7, licensed: 5, provisional: 1, expiring: 2, unpaid: 1, suspended: 2, none: 1 });
  });
});

describe("currentLicence", () => {
  it("prefers the newest ACTIVE licence, else the newest of any status", () => {
    expect(currentLicence([{ status: "REVOKED", n: 1 }, { status: "ACTIVE", n: 2 }])?.n).toBe(2);
    expect(currentLicence([{ status: "EXPIRED", n: 1 }, { status: "REVOKED", n: 2 }])?.n).toBe(1);
    expect(currentLicence([])).toBeNull();
  });
});

describe("parseCentreFilter", () => {
  it("accepts known keys and falls back to all", () => {
    for (const f of CENTRE_FILTERS) expect(parseCentreFilter(f)).toBe(f);
    expect(parseCentreFilter(undefined)).toBe("all");
    expect(parseCentreFilter("bogus")).toBe("all");
    expect(parseCentreFilter(["expiring", "none"])).toBe("expiring");
  });
});
