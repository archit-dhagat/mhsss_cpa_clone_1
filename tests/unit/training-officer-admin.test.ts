import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

import { csvCell, toCsv, exportTable, EXPORT_HEADER, type ExportStaff } from "@/app/regulator/training/_lib/export-csv";
import { safeHttpUrl } from "@/app/regulator/training/_lib/data";
import { entryFingerprint, openEntries, parseUnmatched, withoutFingerprint } from "@/app/admin/training/_lib/unmatched";
import type { UnmatchedEntry } from "@/lib/training/types";

describe("csvCell", () => {
  it("leaves plain values alone", () => {
    expect(csvCell("Sunrise Day Care Centre")).toBe("Sunrise Day Care Centre");
    expect(csvCell(3)).toBe("3");
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
    expect(csvCell(Number.NaN)).toBe("");
  });

  it("quotes commas, quotes and newlines", () => {
    expect(csvCell("Persaud, Andrea")).toBe('"Persaud, Andrea"');
    expect(csvCell('The "Acorn"')).toBe('"The ""Acorn"""');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(csvCell(" padded ")).toBe('" padded "');
  });

  it("guards against formula injection", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe("\"'=HYPERLINK(\"\"http://x\"\")\"");
    expect(csvCell("+1 592")).toBe("'+1 592");
    expect(csvCell("-2+3")).toBe("'-2+3");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvCell("\tcmd")).toBe("'\tcmd");
    expect(csvCell("=1,2")).toBe("\"'=1,2\"");
  });

  it("does not prefix numbers", () => {
    expect(csvCell(-4)).toBe("-4");
  });

  it("toCsv joins with CRLF and ends with a newline", () => {
    expect(toCsv([["a", "b"], [1, "=x"]])).toBe("a,b\r\n1,'=x\r\n");
  });
});

describe("exportTable", () => {
  const courses = [
    { id: "c1", contentType: "COURSE", recommended: true, positions: null },
    { id: "c2", contentType: "COURSE", recommended: true, positions: null },
    { id: "s1", contentType: "SPECIALIZATION", recommended: true, positions: null },
  ];
  const staff: ExportStaff[] = [
    {
      fullName: "Zara Bacchus",
      position: "CAREGIVER",
      status: "ACTIVE",
      trainingState: "MEMBER",
      facilityId: "f1",
      facility: { name: "Sunrise Day Care Centre", regionId: "R4" },
      records: [
        { courseId: "c1", overallProgress: 100, isCompleted: true, source: "MOCK", verifiedById: null, lastActivityAt: new Date("2026-11-02T10:00:00Z") },
        { courseId: "c2", overallProgress: 40, isCompleted: false, source: "MOCK", verifiedById: null, lastActivityAt: new Date("2026-12-01T10:00:00Z") },
      ],
    },
    {
      fullName: "Melissa Ramsammy",
      position: "ASSISTANT",
      status: "ACTIVE",
      trainingState: "NOT_INVITED",
      facilityId: "f1",
      facility: { name: "Sunrise Day Care Centre", regionId: "R4" },
      records: [{ courseId: "c1", overallProgress: 100, isCompleted: true, source: "MANUAL", verifiedById: null, lastActivityAt: null }],
    },
    {
      fullName: "Ann Hinds",
      position: "DIRECTOR",
      status: "LEFT",
      trainingState: "REMOVED",
      facilityId: "f0",
      facility: { name: "Acorn Home Care", regionId: "R5" },
      records: [],
    },
  ];

  const table = exportTable(staff, courses, (r) => `Region ${r.slice(1)}`);

  it("has the minimised header (no email or phone)", () => {
    expect(table[0]).toEqual([...EXPORT_HEADER]);
    expect(table[0].join(",").toLowerCase()).not.toMatch(/email|phone/);
  });

  it("orders by centre then name and counts courses only", () => {
    expect(table.slice(1).map((r) => r[2])).toEqual(["Ann Hinds", "Melissa Ramsammy", "Zara Bacchus"]);
    const zara = table[3];
    expect(zara).toEqual(["Sunrise Day Care Centre", "Region 4", "Zara Bacchus", "Caregiver", "Active", "Joined", 1, 2, "2026-12-01"]);
  });

  it("does not count an unverified manual certificate as completed", () => {
    const melissa = table[2];
    expect(melissa[6]).toBe(0);
    expect(melissa[7]).toBe(2);
    expect(melissa[8]).toBe("");
  });
});

describe("safeHttpUrl", () => {
  it("accepts http(s) only", () => {
    expect(safeHttpUrl("https://www.coursera.org/verify/ABC123")).toBe("https://www.coursera.org/verify/ABC123");
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,x")).toBeNull();
    expect(safeHttpUrl("not a url")).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
  });
});

describe("unmatched rows", () => {
  const tamika: UnmatchedEntry = {
    row: { externalId: "mps-learner-40217", contentId: "psychological-first-aid-uab", contentType: "Course", isCompleted: true, email: "Tamika@Example.org" },
    reason: "UNKNOWN_EXTERNAL_ID",
    suggestion: { staffId: "st1", by: "EMAIL" },
  };
  const unknownCourse: UnmatchedEntry = {
    row: { externalId: "cpa-abc", contentId: "no-such-course", contentType: "Course", isCompleted: false },
    reason: "UNKNOWN_CONTENT",
  };

  it("fingerprint is an opaque hash that ignores email case and whitespace", () => {
    expect(entryFingerprint(tamika)).toMatch(/^[0-9a-f]{32}$/);
    expect(entryFingerprint(tamika)).not.toContain("tamika");
    expect(entryFingerprint({ ...tamika, row: { ...tamika.row, contentId: "other" } })).not.toBe(entryFingerprint(tamika));
    expect(entryFingerprint({ ...tamika, row: { ...tamika.row, email: " TAMIKA@example.org " } })).toBe(entryFingerprint(tamika));
  });

  it("parseUnmatched drops malformed items", () => {
    expect(parseUnmatched(null)).toEqual([]);
    expect(parseUnmatched({})).toEqual([]);
    expect(parseUnmatched([tamika, 3, null, { row: {} }, { row: { contentId: "x" }, reason: "OTHER" }, unknownCourse])).toEqual([tamika, unknownCourse]);
  });

  it("openEntries keeps the newest copy of a repeated row, with its run and index", () => {
    const open = openEntries([
      { id: "new", unmatched: [unknownCourse, tamika] },
      { id: "old", unmatched: [tamika] },
      { id: "empty", unmatched: null },
    ]);
    expect(open.map((o) => [o.runId, o.index])).toEqual([
      ["new", 0],
      ["new", 1],
    ]);
  });

  it("withoutFingerprint removes every copy and keeps the rest", () => {
    const { next, removed } = withoutFingerprint([tamika, unknownCourse, tamika, "junk"], entryFingerprint(tamika));
    expect(removed).toBe(2);
    expect(next).toEqual([unknownCourse, "junk"]);
    expect(withoutFingerprint(null, "x")).toEqual({ next: [], removed: 0 });
  });
});
