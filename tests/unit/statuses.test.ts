import { describe, expect, it } from "vitest";
import {
  ALLOWED_TRANSITIONS,
  APP_STATUSES,
  canTransition,
  isEndpointOnlyTransition,
  progressIndex,
  type AppStatus,
} from "@/lib/statuses";
import {
  SUBSIDY_STATUSES,
  SUBSIDY_TRANSITIONS,
  canTransition as canSubsidyTransition,
  normaliseSubsidyStatus,
} from "@/lib/subsidy";
import {
  ADOPTION_STATUSES,
  ADOPTION_TRANSITIONS,
  FOSTER_TRANSITIONS,
  canTransitionCase,
  isEndpointOnly,
} from "@/lib/adoption-statuses";

describe("licensing ALLOWED_TRANSITIONS", () => {
  it("covers every status and only targets known statuses", () => {
    expect(Object.keys(ALLOWED_TRANSITIONS).sort()).toEqual([...APP_STATUSES].sort());
    for (const targets of Object.values(ALLOWED_TRANSITIONS)) {
      for (const t of targets) expect(APP_STATUSES).toContain(t);
    }
  });

  it.each<[AppStatus, AppStatus]>([
    ["DRAFT", "SUBMITTED"],
    ["SUBMITTED", "UNDER_REVIEW"],
    ["UNDER_REVIEW", "DOCS_REQUESTED"],
    ["DOCS_REQUESTED", "SUBMITTED"],
    ["UNDER_REVIEW", "EXTERNAL_CHECKS"],
    ["EXTERNAL_CHECKS", "REGISTERED"],
    ["REGISTERED", "ASSESSMENT_SCHEDULED"],
    ["ASSESSMENT_SCHEDULED", "ASSESSMENT_COMPLETE"],
    ["ASSESSMENT_SCHEDULED", "COMPLIANCE_NOTICE"],
    ["ASSESSMENT_SCHEDULED", "REFUSED"],
    ["ASSESSMENT_COMPLETE", "LICENSED"],
    ["ASSESSMENT_COMPLETE", "PROVISIONAL"],
    ["COMPLIANCE_NOTICE", "PROVISIONAL"],
    ["COMPLIANCE_NOTICE", "ASSESSMENT_SCHEDULED"],
    ["PROVISIONAL", "ASSESSMENT_SCHEDULED"],
    ["PROVISIONAL", "REVOKED"],
    ["LICENSED", "REVOKED"],
  ])("allows %s → %s", (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each<[AppStatus, AppStatus]>([
    ["DRAFT", "LICENSED"],
    ["SUBMITTED", "LICENSED"],
    ["UNDER_REVIEW", "REGISTERED"], // external checks cannot be skipped
    ["REGISTERED", "LICENSED"], // assessment cannot be skipped
    ["EXTERNAL_CHECKS", "ASSESSMENT_SCHEDULED"],
    ["COMPLIANCE_NOTICE", "LICENSED"], // full licence only after a passed assessment
    ["LICENSED", "PROVISIONAL"],
    ["LICENSED", "UNDER_REVIEW"],
    ["REFUSED", "UNDER_REVIEW"],
    ["REVOKED", "LICENSED"],
    ["WITHDRAWN", "SUBMITTED"],
  ])("refuses %s → %s", (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });

  it("has no exits from refused, revoked or withdrawn", () => {
    for (const s of ["REFUSED", "REVOKED", "WITHDRAWN"] as AppStatus[]) {
      expect(ALLOWED_TRANSITIONS[s]).toEqual([]);
    }
  });

  it("reserves record-creating moves for their own endpoints", () => {
    expect(isEndpointOnlyTransition("DRAFT", "SUBMITTED")).toBe(true);
    expect(isEndpointOnlyTransition("REGISTERED", "ASSESSMENT_SCHEDULED")).toBe(true);
    expect(isEndpointOnlyTransition("ASSESSMENT_COMPLETE", "LICENSED")).toBe(true);
    expect(isEndpointOnlyTransition("COMPLIANCE_NOTICE", "PROVISIONAL")).toBe(true);
    expect(isEndpointOnlyTransition("ASSESSMENT_SCHEDULED", "ASSESSMENT_COMPLETE")).toBe(true);
    expect(isEndpointOnlyTransition("UNDER_REVIEW", "EXTERNAL_CHECKS")).toBe(false);
    expect(isEndpointOnlyTransition("EXTERNAL_CHECKS", "REGISTERED")).toBe(false);
    expect(isEndpointOnlyTransition("LICENSED", "REVOKED")).toBe(false);
  });

  it("places side branches on the progress track", () => {
    expect(progressIndex("DOCS_REQUESTED")).toBe(progressIndex("UNDER_REVIEW"));
    expect(progressIndex("PROVISIONAL")).toBe(progressIndex("LICENSED"));
    expect(progressIndex("REFUSED")).toBe(-1);
  });
});

describe("subsidy SUBSIDY_TRANSITIONS", () => {
  it("covers every status", () => {
    expect(Object.keys(SUBSIDY_TRANSITIONS).sort()).toEqual([...SUBSIDY_STATUSES].sort());
  });

  it("allows the officer flow", () => {
    expect(canSubsidyTransition("SUBMITTED", "UNDER_REVIEW")).toBe(true);
    expect(canSubsidyTransition("SUBMITTED", "APPROVED")).toBe(true);
    expect(canSubsidyTransition("UNDER_REVIEW", "APPROVED")).toBe(true);
    expect(canSubsidyTransition("UNDER_REVIEW", "DECLINED")).toBe(true);
    expect(canSubsidyTransition("APPROVED", "ENDED")).toBe(true);
  });

  it("refuses moves out of final states and backwards", () => {
    expect(canSubsidyTransition("DECLINED", "APPROVED")).toBe(false);
    expect(canSubsidyTransition("ENDED", "APPROVED")).toBe(false);
    expect(canSubsidyTransition("APPROVED", "DECLINED")).toBe(false);
    expect(canSubsidyTransition("APPROVED", "UNDER_REVIEW")).toBe(false);
    expect(canSubsidyTransition("SUBMITTED", "ENDED")).toBe(false);
  });

  it("maps legacy Georgia CAPS values", () => {
    expect(normaliseSubsidyStatus("DENIED")).toBe("DECLINED");
    expect(normaliseSubsidyStatus("DOCS_REQUESTED")).toBe("UNDER_REVIEW");
    expect(normaliseSubsidyStatus("WITHDRAWN")).toBe("ENDED");
    expect(canSubsidyTransition("DENIED", "APPROVED")).toBe(false);
  });
});

describe("adoption and foster transitions", () => {
  it("cover every status in both flows", () => {
    expect(Object.keys(ADOPTION_TRANSITIONS).sort()).toEqual([...ADOPTION_STATUSES].sort());
    expect(Object.keys(FOSTER_TRANSITIONS).sort()).toEqual([...ADOPTION_STATUSES].sort());
  });

  it("allows the adoption flow", () => {
    const path = ["SUBMITTED", "SCREENING", "ASSESSMENT", "BOARD_REVIEW", "APPROVED", "COURT_PENDING", "ORDER_GRANTED", "CLOSED"];
    for (let i = 0; i < path.length - 1; i++) {
      expect(canTransitionCase("ADOPTION", path[i], path[i + 1])).toBe(true);
    }
    expect(canTransitionCase("ADOPTION", "BOARD_REVIEW", "DEFERRED")).toBe(true);
    expect(canTransitionCase("ADOPTION", "DEFERRED", "BOARD_REVIEW")).toBe(true);
  });

  it("allows the foster flow without a Board or court step", () => {
    const path = ["SUBMITTED", "SCREENING", "ASSESSMENT", "APPROVED", "APPROVED_CARER", "CLOSED"];
    for (let i = 0; i < path.length - 1; i++) {
      expect(canTransitionCase("FOSTER", path[i], path[i + 1])).toBe(true);
    }
    expect(canTransitionCase("FOSTER", "ASSESSMENT", "BOARD_REVIEW")).toBe(false);
    expect(canTransitionCase("FOSTER", "APPROVED", "COURT_PENDING")).toBe(false);
  });

  it("refuses skipped and invalid moves", () => {
    expect(canTransitionCase("ADOPTION", "SUBMITTED", "APPROVED")).toBe(false);
    expect(canTransitionCase("ADOPTION", "SCREENING", "BOARD_REVIEW")).toBe(false);
    expect(canTransitionCase("ADOPTION", "APPROVED", "ORDER_GRANTED")).toBe(false);
    expect(canTransitionCase("ADOPTION", "REJECTED", "SCREENING")).toBe(false);
    expect(canTransitionCase("ADOPTION", "CLOSED", "SUBMITTED")).toBe(false);
    expect(canTransitionCase("ADOPTION", "SUBMITTED", "NOT_A_STATUS")).toBe(false);
    expect(canTransitionCase("ADOPTION", "NOT_A_STATUS", "SCREENING")).toBe(false);
  });

  it("reserves Board decisions and court orders for their endpoints", () => {
    expect(isEndpointOnly("ADOPTION", "BOARD_REVIEW", "APPROVED")).toBe(true);
    expect(isEndpointOnly("ADOPTION", "BOARD_REVIEW", "REJECTED")).toBe(true);
    expect(isEndpointOnly("ADOPTION", "COURT_PENDING", "ORDER_GRANTED")).toBe(true);
    expect(isEndpointOnly("ADOPTION", "SUBMITTED", "SCREENING")).toBe(false);
    expect(isEndpointOnly("FOSTER", "ASSESSMENT", "APPROVED")).toBe(false);
  });
});
