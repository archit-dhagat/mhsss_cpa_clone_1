import { describe, expect, it, vi } from "vitest";

// licensing.ts is server code: stub Prisma so nothing connects.
vi.mock("@/lib/db", () => ({ prisma: {} }));

import { formatLicenceNumber, calcLicenseFee } from "@/lib/format";
import { generateLicenceNumber, nextLicenceSequence, LicensingError } from "@/lib/licensing";
import { licenceExpiry, licenceState, expiryText } from "@/lib/licence-status";

const LICENCE_RE = /^CPA-(DC|NC|HB)-R(10|[1-9])-\d{6}$/;

/** A fake transaction whose INSERT … RETURNING counts per sequence id, like the real table. */
function fakeTx() {
  const seq = new Map<string, number>();
  const calls: unknown[][] = [];
  const tx = {
    $queryRaw: (_strings: TemplateStringsArray, ...values: unknown[]) => {
      calls.push(values);
      const id = String(values[0]);
      const next = (seq.get(id) ?? 0) + 1;
      seq.set(id, next);
      return Promise.resolve([{ lastValue: next }]);
    },
  };
  return { tx: tx as never, calls };
}

describe("licence number format", () => {
  it("formats CPA-<type>-<region>-<6 digits>", () => {
    expect(formatLicenceNumber("DAY_CARE", "R4", 2)).toBe("CPA-DC-R4-000002");
    expect(formatLicenceNumber("NIGHT_CARE", "R10", 123)).toBe("CPA-NC-R10-000123");
    expect(formatLicenceNumber("HOME_BASED", "R1", 999999)).toBe("CPA-HB-R1-999999");
    expect(formatLicenceNumber("DAY_CARE", "R4", 1)).toMatch(LICENCE_RE);
  });

  it("maps legacy Georgia licence codes", () => {
    expect(formatLicenceNumber("CCLC", "R4", 7)).toBe("CPA-DC-R4-000007");
    expect(formatLicenceNumber("FCCLH", "R6", 7)).toBe("CPA-HB-R6-000007");
  });

  it("rejects unknown types, regions and out-of-range sequences", () => {
    expect(() => formatLicenceNumber("GROUP_HOME", "R4", 1)).toThrow();
    expect(() => formatLicenceNumber("DAY_CARE", "R11", 1)).toThrow();
    expect(() => formatLicenceNumber("DAY_CARE", "R0", 1)).toThrow();
    expect(() => formatLicenceNumber("DAY_CARE", "4", 1)).toThrow();
    expect(() => formatLicenceNumber("DAY_CARE", "R4", 0)).toThrow();
    expect(() => formatLicenceNumber("DAY_CARE", "R4", 1_000_000)).toThrow();
    expect(() => formatLicenceNumber("DAY_CARE", "R4", 1.5)).toThrow();
  });
});

describe("licence number sequence", () => {
  it("counts up per licence type and region", async () => {
    const { tx, calls } = fakeTx();
    expect(await generateLicenceNumber(tx, "DAY_CARE", "R4")).toBe("CPA-DC-R4-000001");
    expect(await generateLicenceNumber(tx, "DAY_CARE", "R4")).toBe("CPA-DC-R4-000002");
    // Separate sequences for another region and another type.
    expect(await generateLicenceNumber(tx, "DAY_CARE", "R6")).toBe("CPA-DC-R6-000001");
    expect(await generateLicenceNumber(tx, "NIGHT_CARE", "R4")).toBe("CPA-NC-R4-000001");
    expect(await generateLicenceNumber(tx, "DAY_CARE", "R4")).toBe("CPA-DC-R4-000003");
    // Sequence row id is "<code>-<region>".
    expect(calls[0][0]).toBe("DC-R4");
    expect(calls[3][0]).toBe("NC-R4");
  });

  it("refuses an unknown licence type before touching the database", async () => {
    const { tx, calls } = fakeTx();
    await expect(nextLicenceSequence(tx, "GROUP_HOME", "R4")).rejects.toBeInstanceOf(LicensingError);
    expect(calls).toHaveLength(0);
  });
});

describe("provisional and full licence expiry", () => {
  const terms = { validityMonths: 12, provisionalMonths: 3 };

  it("adds 3 months for a provisional licence and 12 for a full one", () => {
    const issued = new Date(2026, 0, 15, 10, 0);
    expect(licenceExpiry(issued, "PROVISIONAL", terms)).toEqual(new Date(2026, 3, 15, 10, 0));
    expect(licenceExpiry(issued, "FULL", terms)).toEqual(new Date(2027, 0, 15, 10, 0));
  });

  it("is month-end safe (never spills into the next month)", () => {
    expect(licenceExpiry(new Date(2026, 10, 30), "PROVISIONAL", terms)).toEqual(new Date(2027, 1, 28));
    expect(licenceExpiry(new Date(2027, 10, 30), "PROVISIONAL", terms)).toEqual(new Date(2028, 1, 29)); // leap year
    expect(licenceExpiry(new Date(2028, 1, 29), "FULL", terms)).toEqual(new Date(2029, 1, 28));
  });

  it("follows the configured periods", () => {
    const issued = new Date(2026, 5, 1);
    expect(licenceExpiry(issued, "PROVISIONAL", { validityMonths: 12, provisionalMonths: 2 })).toEqual(new Date(2026, 7, 1));
  });

  it("shows a provisional licence as expiring in its last 30 days and expired after", () => {
    const now = new Date(2026, 0, 1);
    const l = (days: number) => ({ status: "ACTIVE", provisional: true, expiresAt: new Date(now.getTime() + days * 86400000) });
    expect(licenceState(l(60), now)).toBe("PROVISIONAL");
    expect(licenceState(l(30), now)).toBe("EXPIRING");
    expect(licenceState(l(-1), now)).toBe("EXPIRED");
    expect(licenceState({ ...l(60), status: "REVOKED" }, now)).toBe("REVOKED");
    expect(licenceState({ ...l(60), provisional: false }, now)).toBe("ACTIVE");
    expect(expiryText(l(1).expiresAt, now)).toBe("Expires in 1 day");
    expect(expiryText(l(-3).expiresAt, now)).toBe("Expired 3 days ago");
  });
});

describe("licence fee (illustrative defaults)", () => {
  it("is flat per licence type", () => {
    expect(calcLicenseFee("DAY_CARE")).toBe(15000);
    expect(calcLicenseFee("HOME_BASED", 6)).toBe(5000);
    expect(calcLicenseFee("CCLC")).toBe(15000);
  });
});
