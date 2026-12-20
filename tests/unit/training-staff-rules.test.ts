import { describe, expect, it } from "vitest";
import {
  certificateSchema,
  cleanOptional,
  courseProgressState,
  importSchema,
  inviteBlockReason,
  inviteSchema,
  isCourseraVerifyUrl,
  isEditable,
  needsProviderRemoval,
  staffCreateSchema,
  staffPatchSchema,
  validRowLines,
} from "@/app/api/training/staff/_lib/rules";
import { parseRosterCsv, ROSTER_TEMPLATE_HEADER } from "@/lib/training/csv";

describe("isCourseraVerifyUrl", () => {
  it.each([
    "https://coursera.org/verify/DEMO123",
    "https://www.coursera.org/verify/ABC-123_x",
    "https://www.coursera.org/account/accomplishments/certificate/ABC123",
    "https://coursera.org/account/accomplishments/specialization/XYZ789",
    "https://www.coursera.org/account/accomplishments/verify/ABC123?utm_source=link",
    "  https://coursera.org/verify/DEMO123/  ",
    "https://WWW.COURSERA.ORG/verify/ABC",
  ])("accepts %s", (url) => expect(isCourseraVerifyUrl(url)).toBe(true));

  it.each([
    ["empty", ""],
    ["http", "http://coursera.org/verify/ABC"],
    ["javascript", "javascript:alert(1)//coursera.org/verify/x"],
    ["lookalike suffix", "https://coursera.org.evil.com/verify/ABC"],
    ["lookalike prefix", "https://evilcoursera.org/verify/ABC"],
    ["subdomain", "https://blog.coursera.org/verify/ABC"],
    ["credentials", "https://coursera.org@evil.com/verify/x"],
    ["user on real host", "https://user:pw@coursera.org/verify/x"],
    ["port", "https://coursera.org:8443/verify/ABC"],
    ["wrong path", "https://coursera.org/learn/some-course"],
    ["no id", "https://coursera.org/verify/"],
    ["no id after accomplishments", "https://www.coursera.org/account/accomplishments/"],
    ["prefix lookalike", "https://coursera.org/verifyABC"],
    ["traversal chars", "https://coursera.org/verify/%3Cscript%3E"],
    ["not a url", "coursera.org/verify/ABC"],
    ["too long", `https://coursera.org/verify/${"a".repeat(600)}`],
  ])("rejects %s", (_name, url) => expect(isCourseraVerifyUrl(url)).toBe(false));
});

describe("inviteBlockReason", () => {
  const base = { status: "ACTIVE", trainingState: "NOT_INVITED", email: "a@example.com" };
  it("allows an active, not invited person with an email", () => expect(inviteBlockReason(base)).toBeNull());
  it("allows re-inviting someone whose membership was removed", () =>
    expect(inviteBlockReason({ ...base, trainingState: "REMOVED" })).toBeNull());
  it("refuses staff who left", () => expect(inviteBlockReason({ ...base, status: "LEFT" })).toMatch(/left/));
  it("refuses someone already invited", () => expect(inviteBlockReason({ ...base, trainingState: "INVITED" })).toMatch(/invited/i));
  it("refuses a member", () => expect(inviteBlockReason({ ...base, trainingState: "MEMBER" })).toMatch(/member/i));
  it("needs an email", () => expect(inviteBlockReason({ ...base, email: null })).toMatch(/email/i));
  it("checks leaving before anything else", () =>
    expect(inviteBlockReason({ status: "LEFT", trainingState: "MEMBER", email: null })).toMatch(/left/));
});

describe("state helpers", () => {
  it("only active staff are editable", () => {
    expect(isEditable({ status: "ACTIVE" })).toBe(true);
    expect(isEditable({ status: "LEFT" })).toBe(false);
  });
  it("removes provider membership only for invited or member", () => {
    expect(needsProviderRemoval("INVITED")).toBe(true);
    expect(needsProviderRemoval("MEMBER")).toBe(true);
    expect(needsProviderRemoval("NOT_INVITED")).toBe(false);
    expect(needsProviderRemoval("REMOVED")).toBe(false);
  });
  it("cleanOptional", () => {
    expect(cleanOptional(undefined)).toBeUndefined();
    expect(cleanOptional(null)).toBeNull();
    expect(cleanOptional("  ")).toBeNull();
    expect(cleanOptional(" A@B.com ", true)).toBe("a@b.com");
    expect(cleanOptional(" 592 ")).toBe("592");
  });
});

describe("courseProgressState", () => {
  const r = (o: Partial<Parameters<typeof courseProgressState>[0] & object>) => ({
    overallProgress: null,
    isCompleted: false,
    source: "MOCK",
    verifiedById: null,
    ...o,
  });
  it("no record is not started", () => expect(courseProgressState(undefined)).toBe("NOT_STARTED"));
  it("unverified manual is awaiting check even when completed", () =>
    expect(courseProgressState(r({ source: "MANUAL", isCompleted: true }))).toBe("AWAITING_CHECK"));
  it("verified manual is completed", () =>
    expect(courseProgressState(r({ source: "MANUAL", isCompleted: true, verifiedById: "u1" }))).toBe("COMPLETED"));
  it("synced completion", () => expect(courseProgressState(r({ isCompleted: true, overallProgress: 100 }))).toBe("COMPLETED"));
  it("in progress", () => expect(courseProgressState(r({ overallProgress: 25 }))).toBe("IN_PROGRESS"));
  it("zero progress is not started", () => expect(courseProgressState(r({ overallProgress: 0 }))).toBe("NOT_STARTED"));
});

describe("request schemas", () => {
  it("create: valid row, blank optional fields dropped, email lower-cased", () => {
    const p = staffCreateSchema.safeParse({
      facilityId: "f1",
      fullName: "Jane Doe",
      email: "Jane@Example.com",
      phone: "",
      position: "caregiver",
      startDate: "2024-01-15",
    });
    expect(p.success).toBe(true);
    if (p.success) {
      expect(p.data.email).toBe("jane@example.com");
      expect(p.data.phone).toBeUndefined();
      expect(p.data.position).toBe("CAREGIVER");
      expect(p.data.startDate).toBeInstanceOf(Date);
    }
  });
  it("create: rejects unknown fields (no externalId or trainingState from the client)", () => {
    const p = staffCreateSchema.safeParse({
      facilityId: "f1",
      fullName: "Jane Doe",
      position: "COOK",
      startDate: "2024-01-15",
      trainingState: "MEMBER",
    });
    expect(p.success).toBe(false);
  });
  it("create: rejects a future start date and bad position", () => {
    const future = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    expect(staffCreateSchema.safeParse({ facilityId: "f", fullName: "Jo Ann", position: "COOK", startDate: future }).success).toBe(false);
    expect(staffCreateSchema.safeParse({ facilityId: "f", fullName: "Jo Ann", position: "CHEF", startDate: "2024-01-01" }).success).toBe(false);
  });
  it("patch: whitelist only", () => {
    expect(staffPatchSchema.safeParse({ fullName: "New Name" }).success).toBe(true);
    expect(staffPatchSchema.safeParse({ facilityId: "other" }).success).toBe(false);
    expect(staffPatchSchema.safeParse({ externalId: "cpa-x" }).success).toBe(false);
    expect(staffPatchSchema.safeParse({ trainingState: "MEMBER" }).success).toBe(false);
    expect(staffPatchSchema.safeParse({ status: "ACTIVE" }).success).toBe(false);
    expect(staffPatchSchema.safeParse({}).success).toBe(false);
  });
  it("patch: leaving with an end date; end date alone is refused", () => {
    expect(staffPatchSchema.safeParse({ status: "LEFT", endDate: "2025-03-01" }).success).toBe(true);
    expect(staffPatchSchema.safeParse({ status: "LEFT" }).success).toBe(true);
    expect(staffPatchSchema.safeParse({ endDate: "2025-03-01" }).success).toBe(false);
  });
  it("patch: empty email clears, bad email refused", () => {
    expect(staffPatchSchema.safeParse({ email: "" }).success).toBe(true);
    expect(staffPatchSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });
  it("invite needs consent: true", () => {
    expect(inviteSchema.safeParse({ consent: true }).success).toBe(true);
    expect(inviteSchema.safeParse({ consent: false }).success).toBe(false);
    expect(inviteSchema.safeParse({}).success).toBe(false);
    expect(inviteSchema.safeParse({ consent: "true" }).success).toBe(false);
  });
  it("import needs facility and non-empty csv", () => {
    expect(importSchema.safeParse({ facilityId: "f", csv: ROSTER_TEMPLATE_HEADER }).success).toBe(true);
    expect(importSchema.safeParse({ facilityId: "f", csv: "" }).success).toBe(false);
    expect(importSchema.safeParse({ csv: "x" }).success).toBe(false);
  });
  it("certificate validates the verify link", () => {
    const ok = { staffId: "s", courseId: "c", verifyUrl: "https://coursera.org/verify/ABC" };
    expect(certificateSchema.safeParse(ok).success).toBe(true);
    expect(certificateSchema.safeParse({ ...ok, verifyUrl: "https://evil.com/verify/ABC" }).success).toBe(false);
  });
});

describe("validRowLines", () => {
  it("maps accepted rows back to file lines, skipping blank and invalid lines", () => {
    const csv = [
      ROSTER_TEMPLATE_HEADER,
      "Ann Lee,ann@example.com,,CAREGIVER,2024-01-01", // line 2 ok
      "", // line 3 blank
      "B,,,COOK,2024-01-01", // line 4 invalid (name too short)
      "Cara Ng,cara@example.com,,COOK,2024-02-01", // line 5 ok
    ].join("\n");
    const { rows, errors } = parseRosterCsv(csv);
    expect(rows).toHaveLength(2);
    expect(validRowLines(csv, errors)).toEqual([2, 5]);
  });
});
