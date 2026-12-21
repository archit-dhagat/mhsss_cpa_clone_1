import { describe, expect, it } from "vitest";
import {
  allPassed,
  allRecorded,
  applyChange,
  openChecks,
  validateChange,
  validateRecord,
  ALREADY_RECORDED,
  FAILED_NOTE_REQUIRED,
  NOTHING_CHANGED,
  NOT_RECORDED,
  REASON_REQUIRED,
  type CheckState,
} from "@/lib/external-checks";

const fire = (status: string) => ({ agency: "FIRE_SERVICE", status });
const health = (status: string) => ({ agency: "PUBLIC_HEALTH", status });
const building = (status: string) => ({ agency: "BUILDING", status });

describe("openChecks", () => {
  it("defaults to Fire Service and public health when none exist", () => {
    expect(openChecks([])).toEqual(["FIRE_SERVICE", "PUBLIC_HEALTH"]);
  });
  it("lists only checks awaiting a result, in agency order", () => {
    expect(openChecks([building("PENDING"), health("PENDING"), fire("PASSED")])).toEqual(["PUBLIC_HEALTH", "BUILDING"]);
  });
  it("is empty once every check has a result, failed included", () => {
    expect(openChecks([fire("PASSED"), health("FAILED")])).toEqual([]);
  });
});

describe("allRecorded / allPassed", () => {
  it("needs at least one check", () => {
    expect(allRecorded([])).toBe(false);
    expect(allPassed([])).toBe(false);
  });
  it("counts failed as recorded but not passed", () => {
    const checks = [fire("PASSED"), health("FAILED")];
    expect(allRecorded(checks)).toBe(true);
    expect(allPassed(checks)).toBe(false);
  });
  it("pending is neither", () => {
    const checks = [fire("PASSED"), health("PENDING")];
    expect(allRecorded(checks)).toBe(false);
    expect(allPassed(checks)).toBe(false);
  });
  it("all passed", () => {
    expect(allPassed([fire("PASSED"), health("PASSED")])).toBe(true);
  });
});

describe("validateRecord", () => {
  it("allows a first result on a missing or pending check", () => {
    expect(validateRecord(null, { result: "PASSED" })).toBeNull();
    expect(validateRecord(fire("PENDING"), { result: "PASSED" })).toBeNull();
  });
  it("refuses to record over an existing result", () => {
    expect(validateRecord(fire("PASSED"), { result: "FAILED", notes: "Exits blocked" })).toBe(ALREADY_RECORDED);
    expect(validateRecord(fire("FAILED"), { result: "PASSED" })).toBe(ALREADY_RECORDED);
  });
  it("needs a note for a failed result", () => {
    expect(validateRecord(null, { result: "FAILED" })).toBe(FAILED_NOTE_REQUIRED);
    expect(validateRecord(null, { result: "FAILED", notes: " x " })).toBe(FAILED_NOTE_REQUIRED);
    expect(validateRecord(null, { result: "FAILED", notes: "No extinguishers" })).toBeNull();
  });
});

describe("validateChange", () => {
  const failed: CheckState = { status: "FAILED", completedOn: "2026-12-01", reference: "GFS-1", notes: "Exits blocked" };
  const passed: CheckState = { status: "PASSED", completedOn: "2026-12-01", reference: null, notes: null };

  it("refuses a check with no result yet", () => {
    expect(validateChange({ ...passed, status: "PENDING" }, { result: "PASSED", reason: "Re-inspected" })).toBe(NOT_RECORDED);
  });
  it("requires a reason", () => {
    expect(validateChange(failed, { result: "PASSED" })).toBe(REASON_REQUIRED);
    expect(validateChange(failed, { result: "PASSED", reason: "  " })).toBe(REASON_REQUIRED);
    expect(validateChange(failed, { result: "PASSED", reason: "x".repeat(501) })).toBe(REASON_REQUIRED);
  });
  it("refuses when nothing has changed", () => {
    expect(validateChange(failed, { result: "FAILED", checkedOn: "2026-12-01", reference: "GFS-1", reason: "Typo" })).toBe(NOTHING_CHANGED);
    expect(validateChange(passed, { result: "PASSED", reference: "", reason: "Typo" })).toBe(NOTHING_CHANGED);
  });
  it("allows a result change", () => {
    expect(validateChange(failed, { result: "PASSED", reason: "Re-inspected after exits cleared" })).toBeNull();
  });
  it("allows a date-only change", () => {
    expect(validateChange(passed, { result: "PASSED", checkedOn: "2026-11-30", reason: "Wrong date entered" })).toBeNull();
  });
  it("allows a certificate number change", () => {
    expect(validateChange(passed, { result: "PASSED", reference: "PH-22", reason: "Certificate arrived" })).toBeNull();
  });
  it("needs a note when changing to failed", () => {
    expect(validateChange(passed, { result: "FAILED", reason: "Report misread" })).toBe(FAILED_NOTE_REQUIRED);
    expect(validateChange(passed, { result: "FAILED", reason: "Report misread", notes: "Kitchen not compliant" })).toBeNull();
  });
  it("applyChange keeps omitted fields and clears an emptied certificate number", () => {
    expect(applyChange(failed, { result: "PASSED" })).toEqual({ ...failed, status: "PASSED" });
    expect(applyChange(failed, { result: "FAILED", reference: "" }).reference).toBeNull();
  });
});
