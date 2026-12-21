import { describe, expect, it } from "vitest";
import { areaState, areaSummary, canRecordOutcome, unmarkedMessage } from "@/lib/assessment-areas";
import { STANDARD_AREAS } from "@/lib/standards";

const all = STANDARD_AREAS.map((a) => ({ areaCode: a.code, note: null }));
const [A, B] = STANDARD_AREAS.map((a) => a.code);

describe("areaState", () => {
  it("is NOT_CHECKED with no mark and no findings", () => {
    expect(areaState(A, [], [])).toBe("NOT_CHECKED");
  });
  it("is SATISFACTORY with a mark and no findings", () => {
    expect(areaState(A, [{ areaCode: A }], [])).toBe("SATISFACTORY");
  });
  it("is SATISFACTORY_WITH_NOTES with a mark and findings", () => {
    expect(areaState(A, [{ areaCode: A }], [{ indicatorCode: A }])).toBe("SATISFACTORY_WITH_NOTES");
  });
  it("is FINDING with findings and no mark", () => {
    expect(areaState(A, [], [{ indicatorCode: A }])).toBe("FINDING");
  });
  it("ignores marks and findings for other areas", () => {
    expect(areaState(A, [{ areaCode: B }], [{ indicatorCode: B }])).toBe("NOT_CHECKED");
  });
});

describe("areaSummary", () => {
  it("counts satisfactory (with or without notes), notes and unmarked", () => {
    const s = areaSummary([{ areaCode: A }, { areaCode: B }], [{ indicatorCode: B }, { indicatorCode: B }]);
    expect(s).toEqual({ total: STANDARD_AREAS.length, satisfactory: 2, withNotes: 1, unmarked: STANDARD_AREAS.length - 2 });
  });
  it("is all unmarked with nothing recorded", () => {
    expect(areaSummary([], []).unmarked).toBe(STANDARD_AREAS.length);
  });
});

describe("canRecordOutcome", () => {
  it("blocks PASSED while any area is unmarked", () => {
    expect(canRecordOutcome("PASSED", all.slice(1))).toBe("1 area is not yet marked satisfactory");
    expect(canRecordOutcome("PASSED", [])).toBe(`${STANDARD_AREAS.length} areas are not yet marked satisfactory`);
  });
  it("allows PASSED when every area is marked", () => {
    expect(canRecordOutcome("PASSED", all)).toBeNull();
  });
  it("always allows the other outcomes", () => {
    expect(canRecordOutcome("PASSED_WITH_DEFICIENCIES", [])).toBeNull();
    expect(canRecordOutcome("FAILED", [])).toBeNull();
  });
  it("does not let findings block a pass (only marks count)", () => {
    const s = areaSummary(all, STANDARD_AREAS.map((a) => ({ indicatorCode: a.code })));
    expect(s.unmarked).toBe(0);
    expect(s.withNotes).toBe(STANDARD_AREAS.length);
    expect(canRecordOutcome("PASSED", all)).toBeNull();
  });
});

describe("unmarkedMessage", () => {
  it("pluralises", () => {
    expect(unmarkedMessage(1)).toBe("1 area is not yet marked satisfactory");
    expect(unmarkedMessage(3)).toBe("3 areas are not yet marked satisfactory");
  });
});
