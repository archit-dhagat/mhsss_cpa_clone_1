import { describe, expect, it } from "vitest";
import { clearanceAckNote, clearanceFlags, needsClearanceAck, type ClearanceCheckRow } from "@/lib/adoption-clearance";

const row = (o: Partial<ClearanceCheckRow> & { status: string }): ClearanceCheckRow => ({
  id: o.id ?? "chk1",
  subjectId: o.subjectId ?? "u-candace",
  status: o.status,
  appliedAt: o.appliedAt ?? new Date("2026-11-01"),
  subject: o.subject ?? { name: "Candace Lewis", email: "parent@demo.gov" },
});

describe("clearanceFlags", () => {
  it("flags a not-cleared check on the case account holder", () => {
    const flags = clearanceFlags([row({ status: "UNSATISFACTORY" })], "u-candace", []);
    expect(flags).toEqual([{ checkId: "chk1", name: "Candace Lewis", stage: "NOT_CLEARED", label: "Not cleared", basis: "ACCOUNT" }]);
  });

  it("does not flag a cleared check", () => {
    expect(clearanceFlags([row({ status: "DETERMINATION_COMPREHENSIVE" })], "u-candace", [])).toEqual([]);
  });

  it("uses only the latest check per person", () => {
    const checks = [
      row({ id: "old", status: "UNSATISFACTORY", appliedAt: new Date("2025-01-01") }),
      row({ id: "new", status: "DETERMINATION_NATIONAL", appliedAt: new Date("2026-06-01") }),
    ];
    expect(clearanceFlags(checks, "u-candace", [])).toEqual([]);
  });

  it("flags pending checks as not yet cleared", () => {
    expect(clearanceFlags([row({ status: "SEARCHES_IN_PROGRESS" })], "u-candace", [])[0].stage).toBe("WITH_POLICE");
  });

  it("links other people by exact applicant email only, never by name", () => {
    const marlon = row({ id: "m", subjectId: "u-marlon", status: "UNSATISFACTORY", subject: { name: "Marlon Lewis", email: "Marlon@Example.com" } });
    expect(clearanceFlags([marlon], "u-candace", ["marlon@example.com "])[0]).toMatchObject({ checkId: "m", basis: "EMAIL" });
    expect(clearanceFlags([marlon], "u-candace", ["other@example.com"])).toEqual([]);
  });
});

describe("needsClearanceAck / clearanceAckNote", () => {
  it("gates approval and carer registration only", () => {
    expect(needsClearanceAck("APPROVED")).toBe(true);
    expect(needsClearanceAck("APPROVED_CARER")).toBe(true);
    expect(needsClearanceAck("SCREENING")).toBe(false);
  });

  it("names each person and status in the history note", () => {
    const flags = clearanceFlags([row({ status: "UNSATISFACTORY" })], "u-candace", []);
    expect(clearanceAckNote(flags)).toBe("Police clearance reviewed by the officer: Candace Lewis (Not cleared)");
  });
});
