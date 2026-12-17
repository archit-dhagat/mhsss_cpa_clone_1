import { describe, expect, it } from "vitest";
import { formatCaseNumber, parseCaseQuery } from "@/lib/case-number";

describe("formatCaseNumber", () => {
  it("pads to four digits", () => {
    expect(formatCaseNumber("LC", 2026, 7)).toBe("CPA-LC-2026-0007");
  });
});

describe("parseCaseQuery", () => {
  it("ignores empty input", () => {
    expect(parseCaseQuery("  ")).toBeNull();
    expect(parseCaseQuery(undefined)).toBeNull();
  });

  it("reads a full case number", () => {
    expect(parseCaseQuery("CPA-LC-2026-0007")?.exact).toBe("CPA-LC-2026-0007");
  });

  it("tolerates case, spaces, missing dashes and missing prefix", () => {
    for (const q of ["cpa-lc-2026-0007", "lc 2026 7", "LC-2026-0007", "CPALC20260007", " lc-2026-07 "]) {
      expect(parseCaseQuery(q)?.exact).toBe("CPA-LC-2026-0007");
    }
  });

  it("pads subsidy numbers to six digits", () => {
    expect(parseCaseQuery("sub-2026-1234")?.exact).toBe("CPA-SUB-2026-001234");
  });

  it("gives partial fragments when the number is incomplete", () => {
    const q = parseCaseQuery("ad-2026");
    expect(q?.exact).toBeNull();
    expect(q?.partial).toContain("CPA-AD-2026");
    expect(parseCaseQuery("fc")?.partial).toContain("CPA-FC-");
    expect(parseCaseQuery("0014")).toEqual({ exact: null, partial: ["0014"] });
  });
});
