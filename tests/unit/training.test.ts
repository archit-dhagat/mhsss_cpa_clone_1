import { describe, expect, it, vi } from "vitest";

// mock.ts imports Prisma lazily; stub it so nothing connects.
vi.mock("@/lib/db", () => ({ prisma: {} }));

import type { PrismaClient } from "@prisma/client";
import {
  applySync,
  matchRows,
  mergeRecord,
  normaliseContentId,
  planSync,
  rowToRecord,
  type CourseSnapshot,
  type StaffSnapshot,
} from "@/lib/training/match";
import { MOCK_STEP, mockInviteState, mockProgressRows, type MockCourse, type MockStaff } from "@/lib/training/mock";
import { parseCsv, parseEnrollmentCsv, parseRosterCsv, parseTime } from "@/lib/training/csv";
import { centreSummary, regionSummaries, staffSummary, type SummaryCourse, type SummaryStaff } from "@/lib/training/summary";
import { getProvider, providerName } from "@/lib/training/provider";
import { newExternalId } from "@/lib/training/external-id";
import type { EnrollmentRow } from "@/lib/training/types";

const STAFF: StaffSnapshot[] = [
  { id: "s1", externalId: "cpa-aaa", email: "andrea@example.com", trainingState: "MEMBER" },
  { id: "s2", externalId: "cpa-bbb", email: "Shondell@Example.com", trainingState: "INVITED" },
  { id: "s3", externalId: "cpa-ccc", email: "tamika@example.com", trainingState: "NOT_INVITED" },
];
const COURSES: CourseSnapshot[] = [
  { id: "c-intro", contentId: "teaching-early-home-based-childhood", contentType: "COURSE" },
  { id: "c-spec", contentId: "home-based-child-care", contentType: "SPECIALIZATION" },
];
const row = (over: Partial<EnrollmentRow>): EnrollmentRow => ({
  externalId: "cpa-aaa",
  contentId: "teaching-early-home-based-childhood",
  contentType: "Course",
  overallProgress: 40,
  isCompleted: false,
  ...over,
});

describe("training: content id normalisation", () => {
  it.each([
    ["Course~abc", "abc"],
    ["Specialization~home-based-child-care", "home-based-child-care"],
    ["course~xyz", "xyz"],
    ["teaching-early-home-based-childhood", "teaching-early-home-based-childhood"],
    ["  bare-id  ", "bare-id"],
  ])("%s → %s", (input, out) => {
    expect(normaliseContentId(input)).toBe(out);
  });

  it("matches a Course~id row to a course stored with the bare id", () => {
    const r = matchRows([row({ contentId: "Course~teaching-early-home-based-childhood" })], STAFF, COURSES);
    expect(r.matched).toHaveLength(1);
    expect(r.matched[0].courseId).toBe("c-intro");
  });
});

describe("training: enrollment row → record", () => {
  it("maps progress, completion and epoch-ms times", () => {
    const rec = rowToRecord(row({ overallProgress: 100, isCompleted: true, completedAt: 1_700_000_000_000, lastActivityAt: 1_700_000_100_000 }), "s1", COURSES[0]);
    expect(rec).toEqual({
      staffId: "s1",
      courseId: "c-intro",
      overallProgress: 100,
      isCompleted: true,
      completedAt: new Date(1_700_000_000_000),
      lastActivityAt: new Date(1_700_000_100_000),
    });
  });

  it("clamps progress and keeps completedAt null while incomplete", () => {
    const rec = rowToRecord(row({ overallProgress: 140, completedAt: 1 }), "s1", COURSES[0]);
    expect(rec.overallProgress).toBe(100);
    expect(rec.completedAt).toBeNull();
  });

  it("gives specialization rows no progress figure", () => {
    const rec = rowToRecord(row({ contentId: "home-based-child-care", contentType: "Specialization", overallProgress: 50 }), "s1", COURSES[1]);
    expect(rec.overallProgress).toBeNull();
  });
});

describe("training: matcher", () => {
  it("matches only on externalId", () => {
    const r = matchRows([row({}), row({ externalId: "cpa-bbb", email: "andrea@example.com" })], STAFF, COURSES);
    expect(r.matched.map((m) => m.staffId).sort()).toEqual(["s1", "s2"]);
    expect(r.unmatched).toHaveLength(0);
  });

  it("logs an unknown externalId as unmatched", () => {
    const r = matchRows([row({ externalId: "mps-999" })], STAFF, COURSES);
    expect(r.matched).toHaveLength(0);
    expect(r.unmatched).toEqual([{ row: expect.objectContaining({ externalId: "mps-999" }), reason: "UNKNOWN_EXTERNAL_ID" }]);
  });

  it("holds an email match as a suggestion, never applied", () => {
    const r = matchRows([row({ externalId: "mps-999", email: " shondell@example.COM " })], STAFF, COURSES);
    expect(r.matched).toHaveLength(0);
    expect(r.unmatched[0].suggestion).toEqual({ staffId: "s2", by: "EMAIL" });
  });

  it("does not suggest when two staff share the email", () => {
    const dup = [...STAFF, { id: "s4", externalId: "cpa-ddd", email: "andrea@example.com", trainingState: "MEMBER" }];
    const r = matchRows([row({ externalId: "x", email: "andrea@example.com" })], dup, COURSES);
    expect(r.unmatched[0].suggestion).toBeUndefined();
  });

  it("sends unknown content to unmatched", () => {
    const r = matchRows([row({ contentId: "Course~unknown-course" })], STAFF, COURSES);
    expect(r.unmatched).toEqual([{ row: expect.objectContaining({ contentId: "unknown-course" }), reason: "UNKNOWN_CONTENT" }]);
  });

  it("plans promotion of INVITED staff and counts rows", () => {
    const plan = planSync([row({ externalId: "cpa-bbb" }), row({ externalId: "nope" })], STAFF, COURSES);
    expect(plan.promote).toEqual(["s2"]);
    expect([plan.rowsRead, plan.rowsMatched, plan.rowsUnmatched]).toEqual([2, 1, 1]);
  });

  it("never lowers progress, undoes a completion or overwrites a MANUAL record", () => {
    const incoming = rowToRecord(row({ overallProgress: 30 }), "s1", COURSES[0]);
    const merged = mergeRecord(
      { overallProgress: 100, isCompleted: true, completedAt: new Date(5), lastActivityAt: null, source: "MANUAL", matchedBy: "MANUAL" },
      incoming,
      "MOCK"
    );
    expect(merged).toMatchObject({ overallProgress: 100, isCompleted: true, completedAt: new Date(5), source: "MANUAL", matchedBy: "MANUAL" });
    const fresh = mergeRecord(null, incoming, "CSV");
    expect(fresh).toMatchObject({ overallProgress: 30, source: "CSV", matchedBy: "EXTERNAL_ID" });
  });
});

describe("training: applySync writes", () => {
  function fakePrisma() {
    const calls = { upserts: [] as unknown[], promoted: [] as unknown[], runs: [] as Record<string, unknown>[] };
    const tx = {
      centreStaff: {
        findMany: async () => STAFF,
        updateMany: async (a: unknown) => void calls.promoted.push(a),
      },
      trainingCourse: { findMany: async () => COURSES },
      trainingRecord: {
        findMany: async () => [],
        upsert: async (a: unknown) => void calls.upserts.push(a),
      },
      trainingSyncRun: {
        create: async (a: { data: Record<string, unknown> }) => {
          calls.runs.push(a.data);
          return { id: "run1" };
        },
      },
    };
    const prisma = { ...tx, $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx) };
    return { prisma: prisma as unknown as PrismaClient, calls };
  }

  it("upserts matches, promotes invited staff and logs unmatched rows on the run", async () => {
    const { prisma, calls } = fakePrisma();
    const res = await applySync(prisma, "CSV", [
      row({ externalId: "cpa-bbb" }),
      row({ externalId: "mps-1", email: "tamika@example.com" }),
    ]);
    expect(res).toMatchObject({ runId: "run1", rowsRead: 2, rowsMatched: 1, rowsUnmatched: 1, promoted: 1 });
    expect(calls.upserts).toHaveLength(1);
    expect(calls.promoted).toHaveLength(1);
    expect(calls.runs[0]).toMatchObject({ mode: "CSV", rowsUnmatched: 1 });
    expect(calls.runs[0].unmatched).toEqual([
      { row: expect.objectContaining({ externalId: "mps-1" }), reason: "UNKNOWN_EXTERNAL_ID", suggestion: { staffId: "s3", by: "EMAIL" } },
    ]);
  });
});

describe("training: summary", () => {
  const courses: SummaryCourse[] = [
    { id: "a", contentType: "COURSE", recommended: true, positions: null },
    { id: "b", contentType: "COURSE", recommended: true, positions: "" },
    { id: "s", contentType: "SPECIALIZATION", recommended: true, positions: null },
    { id: "cook", contentType: "COURSE", recommended: true, positions: "COOK" },
    { id: "opt", contentType: "COURSE", recommended: false, positions: null },
  ];
  const rec = (courseId: string, overallProgress: number | null, isCompleted = false, source = "MOCK", verifiedById: string | null = null) => ({
    courseId, overallProgress, isCompleted, source, verifiedById,
  });
  const staff: SummaryStaff[] = [
    { id: "x", facilityId: "f1", position: "CAREGIVER", status: "ACTIVE", trainingState: "MEMBER", records: [rec("a", 100, true), rec("b", 50), rec("s", null, true)] },
    { id: "y", facilityId: "f1", position: "CAREGIVER", status: "ACTIVE", trainingState: "NOT_INVITED", records: [rec("a", 100, true, "MANUAL")] },
    { id: "z", facilityId: "f1", position: "COOK", status: "LEFT", trainingState: "REMOVED", records: [rec("a", 100, true)] },
    { id: "w", facilityId: "f2", position: "DIRECTOR", status: "ACTIVE", trainingState: "INVITED", records: [] },
  ];

  it("keeps specializations out of the percentage and average but counts them as completed", () => {
    const s = staffSummary(staff[0], courses);
    expect(s.applicable).toBe(2); // courses a, b (not the COOK-only or non-recommended course)
    expect(s.completed).toBe(1); // a
    expect(s.percent).toBe(50);
    expect([s.specializationsApplicable, s.specializationsCompleted]).toEqual([1, 1]);
    expect(s.averageProgress).toBe(75); // (100 + 50) / 2 courses
  });

  it("does not count an unverified manual certificate as completed", () => {
    const s = staffSummary(staff[1], courses);
    expect(s.completed).toBe(0);
    expect(s.unverifiedManual).toBe(1);
    expect(staffSummary({ ...staff[1], records: [rec("a", 100, true, "MANUAL", "officer1")] }, courses).completed).toBe(1);
  });

  it("applies position-limited courses only to that position", () => {
    expect(staffSummary(staff[2], courses).applicable).toBe(3);
  });

  it("centre and region figures count active staff only", () => {
    const c = centreSummary("f1", staff, courses);
    expect(c).toMatchObject({ activeStaff: 2, invited: 1, members: 1, notInvited: 1, applicable: 4, completed: 1, percent: 25, specializationsCompleted: 1, unverifiedManual: 1 });
    const r = regionSummaries(staff, { f1: "R4", f2: "R7" }, courses);
    expect(r.map((x) => [x.regionId, x.centres, x.activeStaff, x.percent])).toEqual([
      ["R4", 1, 2, 25],
      ["R7", 1, 1, 0],
    ]);
  });
});

describe("training: mock provider", () => {
  const courses: MockCourse[] = [
    { contentId: "b-course", contentType: "COURSE", recommended: true },
    { contentId: "a-course", contentType: "COURSE", recommended: true },
    { contentId: "spec", contentType: "SPECIALIZATION", recommended: true },
  ];

  // Apply rows back onto the snapshot, as applySync would.
  function apply(staff: MockStaff[], rows: EnrollmentRow[]): MockStaff[] {
    return staff.map((s) => {
      const mine = rows.filter((r) => r.externalId === s.externalId);
      if (!mine.length) return s;
      const records = new Map(s.records.map((r) => [r.contentId, r]));
      for (const r of mine) {
        records.set(r.contentId, { contentId: r.contentId, overallProgress: r.overallProgress ?? null, isCompleted: r.isCompleted, completedAt: r.completedAt ?? null });
      }
      return { ...s, trainingState: "MEMBER", records: [...records.values()] };
    });
  }

  const start: MockStaff[] = [
    { externalId: "cpa-1", trainingState: "INVITED", status: "ACTIVE", records: [] },
    { externalId: "cpa-2", trainingState: "MEMBER", status: "ACTIVE", records: [{ contentId: "b-course", overallProgress: 50, isCompleted: false, completedAt: null }, { contentId: "spec", overallProgress: null, isCompleted: false, completedAt: null }] },
    { externalId: "cpa-3", trainingState: "NOT_INVITED", status: "ACTIVE", records: [] },
    { externalId: "cpa-4", trainingState: "MEMBER", status: "LEFT", records: [] },
  ];

  it("is deterministic: same snapshot, same rows", () => {
    expect(mockProgressRows(start, courses, 1000)).toEqual(mockProgressRows(start, courses, 1000));
  });

  it("two syncs give predictable progress", () => {
    const first = mockProgressRows(start, courses, 1000);
    // invited staff start the first recommended course by contentId
    expect(first.find((r) => r.externalId === "cpa-1")).toMatchObject({ contentId: "a-course", overallProgress: MOCK_STEP, isCompleted: false });
    expect(first.find((r) => r.externalId === "cpa-2" && r.contentId === "b-course")).toMatchObject({ overallProgress: 75 });
    expect(first.some((r) => r.externalId === "cpa-3" || r.externalId === "cpa-4")).toBe(false);

    const second = mockProgressRows(apply(start, first), courses, 2000);
    expect(second.find((r) => r.externalId === "cpa-1")).toMatchObject({ contentId: "a-course", overallProgress: 50 });
    const b = second.find((r) => r.externalId === "cpa-2" && r.contentId === "b-course");
    expect(b).toMatchObject({ overallProgress: 100, isCompleted: true, completedAt: 2000 });
    const spec = second.find((r) => r.externalId === "cpa-2" && r.contentId === "spec");
    expect(spec).toMatchObject({ contentType: "Specialization", overallProgress: null, isCompleted: false });
  });

  it("invite returns INVITED, or MEMBER when already a member", () => {
    expect(mockInviteState("NOT_INVITED")).toBe("INVITED");
    expect(mockInviteState("MEMBER")).toBe("MEMBER");
  });
});

describe("training: provider selection and ids", () => {
  it("defaults to the mock provider", () => {
    expect(providerName(undefined)).toBe("mock");
    expect(getProvider("").name).toBe("mock");
  });
  it("csv provider reports no progress of its own", async () => {
    expect(await getProvider("csv").fetchProgress()).toEqual([]);
  });
  it("coursera-api is not configured yet", () => {
    expect(() => getProvider("coursera-api")).toThrow(/not configured yet/);
  });
  it("rejects an unknown provider", () => {
    expect(() => providerName("moodle")).toThrow();
  });
  it("externalId is opaque and unique", () => {
    const a = newExternalId();
    expect(a).toMatch(/^cpa-[A-Za-z0-9_-]{16}$/);
    expect(newExternalId()).not.toBe(a);
  });
});

describe("training: Coursera report CSV", () => {
  it("parses quoted fields with commas, escaped quotes, CRLF and a BOM", () => {
    expect(parseCsv('﻿a,"b, c","say ""hi"""\r\n1,2,3\r\n')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });

  it("reads rows in any column order and normalises ids", () => {
    const csv = [
      "Email,Content Type,External Id,Course Slug,Overall Progress,Completed,Completion Time,Last Activity Time",
      '"Persaud, Andrea <andrea@example.com>",Course,cpa-aaa,Course~teaching-early-home-based-childhood,45%,No,,2026-12-01T10:00:00Z',
      "x@example.com,Specialization,cpa-bbb,Specialization~home-based-child-care,,Yes,1700000000000,",
    ].join("\n");
    const { rows, errors } = parseEnrollmentCsv(csv);
    expect(errors).toEqual([]);
    expect(rows[0]).toMatchObject({ externalId: "cpa-aaa", contentId: "teaching-early-home-based-childhood", contentType: "Course", overallProgress: 45, isCompleted: false, lastActivityAt: Date.parse("2026-12-01T10:00:00Z") });
    expect(rows[0].email).toBe("Persaud, Andrea <andrea@example.com>");
    expect(rows[1]).toMatchObject({ contentId: "home-based-child-care", contentType: "Specialization", overallProgress: null, isCompleted: true, completedAt: 1_700_000_000_000 });
  });

  it("reports bad rows by line and keeps the good ones", () => {
    const csv = [
      "External Id,Content Id,Overall Progress,Completed",
      "cpa-aaa,abc,150,No",
      "cpa-aaa,,10,No",
      ",abc,10,No",
      "cpa-aaa,abc,10,maybe",
      "",
      "cpa-aaa,abc,10,No",
    ].join("\n");
    const { rows, errors } = parseEnrollmentCsv(csv);
    expect(rows).toHaveLength(1);
    expect(errors.map((e) => e.line)).toEqual([2, 3, 4, 5]);
  });

  it("rejects a file without a content id column", () => {
    expect(parseEnrollmentCsv("External Id,Progress\ncpa-1,10").errors[0]).toMatchObject({ line: 1 });
  });

  it("reads epoch seconds, epoch ms and dates", () => {
    expect(parseTime("1700000000")).toBe(1_700_000_000_000);
    expect(parseTime("1700000000000")).toBe(1_700_000_000_000);
    expect(parseTime("")).toBeNull();
    expect(Number.isNaN(parseTime("not a date"))).toBe(true);
  });
});

describe("training: staff roster CSV", () => {
  it("accepts valid rows in any column order", () => {
    const csv = 'Position,Full name,Start date,Email,Phone\ncaregiver,"Narine, Kavita",2024-03-01,Kavita@Example.com,+592 600 1234\nDIRECTOR,Andrea Persaud,15/01/2020,,';
    const { rows, errors } = parseRosterCsv(csv);
    expect(errors).toEqual([]);
    expect(rows[0]).toEqual({ fullName: "Narine, Kavita", email: "kavita@example.com", phone: "+592 600 1234", position: "CAREGIVER", startDate: new Date(Date.UTC(2024, 2, 1)) });
    expect(rows[1]).toMatchObject({ position: "DIRECTOR", startDate: new Date(Date.UTC(2020, 0, 15)) });
    expect(rows[1].email).toBeUndefined();
  });

  it("returns per-row validation errors", () => {
    const csv = [
      "Full name,Email,Phone,Position,Start date",
      "A,bad-email,abc,Chef,31/02/2024",
      "Good Name,dup@example.com,,COOK,2023-01-01",
      "Other Name,DUP@example.com,,COOK,2023-01-01",
      "Future Person,,,OTHER,2999-01-01",
    ].join("\n");
    const { rows, errors } = parseRosterCsv(csv);
    expect(rows).toHaveLength(1);
    const line2 = errors.filter((e) => e.line === 2).map((e) => e.field).sort();
    expect(line2).toEqual(["Email", "Full name", "Phone", "Position", "Start date"]);
    expect(errors.find((e) => e.line === 4)).toMatchObject({ field: "Email", message: "Same email as line 3." });
    expect(errors.find((e) => e.line === 5)).toMatchObject({ field: "Start date" });
  });

  it("rejects a file missing required columns", () => {
    const { errors } = parseRosterCsv("Name,Email\nA B,a@example.com");
    expect(errors.map((e) => e.field)).toEqual(["Position", "Start date"]);
  });
});
