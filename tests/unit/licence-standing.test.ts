import { describe, expect, it } from "vitest";
import { enforcementStanding, isOpenEnforcement, licenceStandingFor } from "@/lib/licence-status";

const NOW = new Date("2026-12-17T12:00:00Z");
const live = { status: "ACTIVE", provisional: false, expiresAt: new Date("2027-12-01T00:00:00Z") };

describe("enforcementStanding", () => {
  it("is null with no cases or only non-restricting ones", () => {
    expect(enforcementStanding([])).toBeNull();
    expect(enforcementStanding([{ actionType: "FINE", status: "RESPONSE_PENDING" }])).toBeNull();
    expect(enforcementStanding([{ actionType: "CITATION", status: "INITIATED" }])).toBeNull();
  });

  it("shows an open restricted licence, flagged when under appeal (Hinds, CPA-EN-2026-0021)", () => {
    expect(enforcementStanding([{ actionType: "RESTRICTED_LICENSE", status: "APPEAL_PENDING" }])).toEqual({
      label: "Licensed with restrictions",
      tone: "warn",
      actionType: "RESTRICTED_LICENSE",
      underAppeal: true,
    });
    expect(enforcementStanding([{ actionType: "RESTRICTED_LICENSE", status: "NOTICE_ISSUED" }])?.underAppeal).toBe(false);
  });

  it("ignores resolved or closed cases", () => {
    for (const status of ["RESOLVED_UPHELD", "RESOLVED_OVERTURNED", "RESOLVED_SETTLED", "CLOSED"]) {
      expect(enforcementStanding([{ actionType: "RESTRICTED_LICENSE", status }])).toBeNull();
    }
    expect(isOpenEnforcement({ actionType: "RESTRICTED_LICENSE", status: "APPEAL_PENDING", resolvedAt: NOW })).toBe(false);
  });

  it("picks the most severe open case", () => {
    const s = enforcementStanding([
      { actionType: "RESTRICTED_LICENSE", status: "APPEAL_PENDING" },
      { actionType: "SHORT_SUSPENSION", status: "NOTICE_ISSUED" },
    ]);
    expect(s?.label).toBe("Licence suspended");
    expect(s?.tone).toBe("danger");
  });
});

describe("licenceStandingFor", () => {
  const restricted = [{ actionType: "RESTRICTED_LICENSE", status: "APPEAL_PENDING" }];
  it("applies to a current licence", () => {
    expect(licenceStandingFor(live, restricted, NOW)?.label).toBe("Licensed with restrictions");
  });
  it("does not override an expired or revoked licence", () => {
    expect(licenceStandingFor({ ...live, expiresAt: new Date("2026-01-01") }, restricted, NOW)).toBeNull();
    expect(licenceStandingFor({ ...live, status: "REVOKED" }, restricted, NOW)).toBeNull();
  });
});
