import { describe, expect, it } from "vitest";
import { phoneError } from "@/lib/phone";
import { childAgeOk } from "@/lib/subsidy";
import { MARITAL_STATUSES, SEX_OPTIONS } from "@/lib/adoption-statuses";
import {
  emptyKeys,
  isoYearsAgo,
  sampleAdoptionApplicants,
  sampleAdoptionChildren,
  sampleBirthParents,
  sampleMedical,
  sampleSubsidyChildren,
  SAMPLE_ADOPTION_REFERENCES,
  SAMPLE_OPERATOR,
  SAMPLE_SUBSIDY_PARENT,
} from "@/lib/demo-samples";

const isEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim());
const pastDate = (v: string) => !!v && !Number.isNaN(Date.parse(v)) && new Date(v).getTime() <= Date.now();
const sexValues: string[] = SEX_OPTIONS.map((s) => s.value);
const age = (iso: string) => (Date.now() - Date.parse(iso)) / (365.25 * 86_400_000);

describe("demo sample data", () => {
  it("phone numbers pass phoneError", () => {
    const phones = [
      ...sampleAdoptionApplicants().map((a) => a.telephone),
      ...SAMPLE_ADOPTION_REFERENCES.map((r) => r.localContact),
      SAMPLE_OPERATOR.contactPhone,
      SAMPLE_SUBSIDY_PARENT.phone,
    ];
    for (const p of phones) expect(phoneError(p)).toBeUndefined();
  });

  it("emails are valid @example.com addresses", () => {
    const emails = [
      ...sampleAdoptionApplicants().map((a) => a.email),
      ...SAMPLE_ADOPTION_REFERENCES.map((r) => r.email),
      SAMPLE_OPERATOR.contactEmail,
    ];
    for (const e of emails) {
      expect(isEmail(e)).toBe(true);
      expect(e.endsWith("@example.com")).toBe(true);
    }
  });

  it("adoption applicants are adults aged 30 to 45 with valid options", () => {
    for (const a of sampleAdoptionApplicants()) {
      expect(pastDate(a.dateOfBirth)).toBe(true);
      expect(age(a.dateOfBirth)).toBeGreaterThanOrEqual(30);
      expect(age(a.dateOfBirth)).toBeLessThan(46);
      expect(sexValues).toContain(a.sex);
    }
    expect(MARITAL_STATUSES.length).toBeGreaterThan(0);
  });

  it("adoption children, birth parents and medicals have past dates and valid genders", () => {
    for (const c of sampleAdoptionChildren()) {
      expect(pastDate(c.dateOfBirth)).toBe(true);
      expect(sexValues).toContain(c.gender);
    }
    const { mother, father } = sampleBirthParents();
    expect(pastDate(mother.dateOfBirth)).toBe(true);
    expect(pastDate(father.dateOfBirth)).toBe(true);
    expect(pastDate(sampleMedical().examinedOn)).toBe(true);
  });

  it("subsidy parent and children pass the subsidy wizard checks", () => {
    expect(SAMPLE_SUBSIDY_PARENT.employer.trim().length).toBeGreaterThanOrEqual(2);
    expect(SAMPLE_SUBSIDY_PARENT.jobTitle.trim().length).toBeGreaterThanOrEqual(2);
    const h = Number(SAMPLE_SUBSIDY_PARENT.hours);
    expect(Number.isInteger(h) && h >= 1 && h <= 100).toBe(true);
    for (const c of sampleSubsidyChildren()) {
      expect(c.dateOfBirth).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(childAgeOk(c.dateOfBirth)).toBe(true);
    }
  });

  it("isoYearsAgo handles month ends", () => {
    expect(isoYearsAgo(1, 0, new Date(Date.UTC(2024, 1, 29)))).toBe("2023-02-28");
    expect(isoYearsAgo(0, 1, new Date(Date.UTC(2026, 2, 31)))).toBe("2026-02-28");
  });

  it("emptyKeys never selects a field that already has an answer", () => {
    const current = { a: "", b: "typed", c: "  " };
    expect(emptyKeys(current, { a: "x", b: "y", c: "z" })).toEqual(["a", "c"]);
  });
});
