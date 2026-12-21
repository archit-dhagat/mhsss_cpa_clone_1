import { describe, expect, it } from "vitest";
import {
  ApiError,
  CAPACITY_TOO_HIGH,
  CENTRE_NAME_TOO_LONG,
  NETWORK_ERROR,
  saveErrorFor,
  validateLicenceStep,
  type LicenceAnswers,
} from "@/app/applicant/apply/validate";
import { childDobError } from "@/lib/subsidy";

const base: LicenceAnswers = {
  licenseType: "DAY_CARE",
  centerName: "Little Kiskadee Day Care",
  regionId: "R4",
  city: "Georgetown",
  addressLine1: "Lot 12 Main Street",
  proposedCapacity: "30",
  ages: ["3 - 5 years"],
  contactPhone: "+592 600 1234",
  contactEmail: "",
};

describe("licence wizard validation", () => {
  it("accepts complete steps", () => {
    for (let i = 0; i < 4; i++) expect(validateLicenceStep(i, base)).toBeUndefined();
  });

  it("caps the number of children at 1,000 with a field error", () => {
    expect(validateLicenceStep(2, { ...base, proposedCapacity: "1000" })).toBeUndefined();
    expect(validateLicenceStep(2, { ...base, proposedCapacity: "99999" })).toEqual({
      field: "w-capacity",
      message: CAPACITY_TOO_HIGH,
    });
    expect(validateLicenceStep(2, { ...base, proposedCapacity: "0" })?.field).toBe("w-capacity");
  });

  it("limits the centre name to 120 characters", () => {
    expect(validateLicenceStep(1, { ...base, centerName: "a".repeat(120) })).toBeUndefined();
    expect(validateLicenceStep(1, { ...base, centerName: "a".repeat(121) })).toEqual({
      field: "w-name",
      message: CENTRE_NAME_TOO_LONG,
    });
  });
});

describe("save error message", () => {
  it("uses the connection message only for network failures", () => {
    expect(saveErrorFor(new TypeError("Failed to fetch")).message).toBe(NETWORK_ERROR);
  });

  it("shows the server's field message on the right step and field", () => {
    const e = new ApiError(CAPACITY_TOO_HIGH, 400, { proposedCapacity: [CAPACITY_TOO_HIGH] });
    expect(saveErrorFor(e)).toEqual({ step: 2, field: "w-capacity", message: CAPACITY_TOO_HIGH });
  });

  it("shows the server's message when no field is named", () => {
    expect(saveErrorFor(new ApiError("Unknown licence type", 400)).message).toBe("Unknown licence type");
  });
});

describe("subsidy child date of birth", () => {
  const now = new Date(2026, 11, 21);
  it("says a future date is in the future, not too old", () => {
    expect(childDobError("2027-03-01", now)).toBe("Date of birth cannot be in the future");
  });
  it("still flags children 6 and over", () => {
    expect(childDobError("2019-01-01", now)).toBe("Child must be under 6");
  });
  it("accepts an eligible child and asks for a missing date", () => {
    expect(childDobError("2023-05-01", now)).toBeNull();
    expect(childDobError("", now)).toBe("Enter a date of birth");
  });
});
