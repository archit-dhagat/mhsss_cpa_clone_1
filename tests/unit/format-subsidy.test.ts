import { describe, expect, it } from "vitest";
import { fmtDate, fmtMoney } from "@/lib/format";
import {
  SUBSIDY_AMOUNT_PER_CHILD_GYD,
  SUBSIDY_PERIOD_MONTHS,
  canApply,
  childAgeOk,
  computeAward,
  effectiveStatus,
  isRenewalDue,
} from "@/lib/subsidy";

describe("G$ formatting", () => {
  it("formats whole dollars without cents", () => {
    expect(fmtMoney(50000)).toBe("G$50,000");
    expect(fmtMoney(0)).toBe("G$0");
    expect(fmtMoney(1234567)).toBe("G$1,234,567");
  });

  it("shows cents only when present", () => {
    expect(fmtMoney(1500.5)).toBe("G$1,500.50");
    expect(fmtMoney(99.99)).toBe("G$99.99");
  });

  it("puts the sign before the currency", () => {
    expect(fmtMoney(-2500)).toBe("-G$2,500");
  });

  it("shows a dash for missing values", () => {
    expect(fmtMoney(null)).toBe("—");
    expect(fmtMoney(undefined)).toBe("—");
    expect(fmtMoney(Number.NaN)).toBe("—");
  });

  it("formats dates as dd MMM yyyy", () => {
    expect(fmtDate(new Date(2026, 11, 16))).toBe("16 Dec 2026");
    expect(fmtDate(null)).toBe("—");
  });
});

describe("subsidy award maths", () => {
  it("uses the 2024 pilot defaults: G$50,000 per child for 3 months", () => {
    expect(SUBSIDY_AMOUNT_PER_CHILD_GYD).toBe(50000);
    expect(SUBSIDY_PERIOD_MONTHS).toBe(3);
  });

  it("multiplies per-child amount by children", () => {
    const start = new Date(2026, 0, 10);
    const a = computeAward(3, start);
    expect(a.perChild).toBe(50000);
    expect(a.children).toBe(3);
    expect(a.total).toBe(150000);
    expect(a.start).toBe(start);
    expect(a.end).toEqual(new Date(2026, 3, 10));
  });

  it("follows live config for amount and period", () => {
    const a = computeAward(2, new Date(2026, 10, 30), 60000, 6);
    expect(a.total).toBe(120000);
    expect(a.end).toEqual(new Date(2027, 4, 30));
  });

  it("is month-end safe", () => {
    expect(computeAward(1, new Date(2026, 10, 30)).end).toEqual(new Date(2027, 1, 28));
  });
});

describe("subsidy eligibility helpers", () => {
  const now = new Date(2026, 5, 15);
  const day = 86400000;

  it("treats an approved award past its end as ended", () => {
    expect(effectiveStatus({ status: "APPROVED", periodEnd: new Date(now.getTime() - day) }, now)).toBe("ENDED");
    expect(effectiveStatus({ status: "APPROVED", periodEnd: new Date(now.getTime() + day) }, now)).toBe("APPROVED");
  });

  it("allows renewal only in the last 14 days of an award", () => {
    expect(isRenewalDue({ status: "APPROVED", periodEnd: new Date(now.getTime() + 10 * day) }, now)).toBe(true);
    expect(isRenewalDue({ status: "APPROVED", periodEnd: new Date(now.getTime() + 40 * day) }, now)).toBe(false);
  });

  it("blocks a new application while one is open or an award runs", () => {
    expect(canApply([], now)).toBe(true);
    expect(canApply([{ status: "SUBMITTED" }], now)).toBe(false);
    expect(canApply([{ status: "DECLINED" }], now)).toBe(true);
    expect(canApply([{ status: "APPROVED", periodEnd: new Date(now.getTime() + 40 * day) }], now)).toBe(false);
    expect(canApply([{ status: "APPROVED", periodEnd: new Date(now.getTime() + 5 * day) }], now)).toBe(true);
  });

  it("accepts children under 6 only, and no future birth dates", () => {
    expect(childAgeOk(new Date(2022, 0, 1), now)).toBe(true);
    expect(childAgeOk(new Date(2020, 0, 1), now)).toBe(false);
    expect(childAgeOk(new Date(2027, 0, 1), now)).toBe(false);
  });
});
