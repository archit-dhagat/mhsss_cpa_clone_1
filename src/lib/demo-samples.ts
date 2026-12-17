/**
 * DEMO HELPERS: fictional sample answers for the "Fill with sample data" button
 * on the application wizards (see DEMO_HELPERS in src/lib/demo.ts). Every name
 * is made up, every phone number is a dummy +592 600-xxxx number and every email
 * is @example.com. Dates are worked out from today so ages stay valid.
 * Pure data and functions: no React, so unit tests can load it.
 */

/** ISO date (yyyy-mm-dd) `years` and `months` before `at`, in UTC to match the wizards' todayIso(). */
export function isoYearsAgo(years: number, months = 0, at = new Date()): string {
  const d = new Date(Date.UTC(at.getUTCFullYear() - years, at.getUTCMonth() - months, 1));
  // Keep the day of month, capped at the end of the target month.
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(at.getUTCDate(), lastDay));
  return d.toISOString().slice(0, 10);
}

/** ISO date `days` before `at`. */
export function isoDaysAgo(days: number, at = new Date()): string {
  return new Date(at.getTime() - days * 86_400_000).toISOString().slice(0, 10);
}

/** Keys of `sample` that have a value while the same key in `current` is still empty. */
export function emptyKeys<T extends object>(current: T, sample: Partial<T>): (keyof T & string)[] {
  return (Object.keys(sample) as (keyof T & string)[]).filter((k) => {
    const s = sample[k];
    const c = current[k];
    const sampleHas = typeof s === "string" ? s.trim() !== "" : s !== undefined;
    const currentEmpty = typeof c === "string" ? c.trim() === "" : c === undefined || c === null;
    return sampleHas && currentEmpty;
  });
}

const ADDRESS_KITTY = "12 Sample Street, Kitty, Georgetown";

// ── Adoption and foster care (src/app/adoption/apply/AdoptionWizard.tsx) ──

/** Applicant 1 and applicant 2 (adults aged 36 and 39). */
export function sampleAdoptionApplicants(at = new Date()) {
  return [
    {
      firstName: "Marcia",
      surname: "Sample",
      sex: "FEMALE",
      dateOfBirth: isoYearsAgo(36, 3, at),
      occupation: "Primary school teacher",
      address: ADDRESS_KITTY,
      telephone: "+592 600-0001",
      email: "marcia.sample@example.com",
      relationshipToChild: "No relation",
    },
    {
      firstName: "Devon",
      surname: "Sample",
      sex: "MALE",
      dateOfBirth: isoYearsAgo(39, 7, at),
      occupation: "Accountant, Sample Trading Ltd",
      address: ADDRESS_KITTY,
      telephone: "+592 600-0002",
      email: "devon.sample@example.com",
      relationshipToChild: "No relation",
    },
  ];
}

export const SAMPLE_ADOPTION_REFERENCES = [
  {
    name: "Joan Example",
    profession: "Head teacher",
    address: "45 Example Avenue, Campbellville, Georgetown",
    localContact: "+592 600-0011",
    email: "joan.example@example.com",
  },
  {
    name: "Ravi Example",
    profession: "Pharmacist",
    address: "8 Sample Road, Bel Air Park, Georgetown",
    localContact: "+592 600-0012",
    email: "ravi.example@example.com",
  },
] as const;

/** Up to four children (aged 4, 2, 6 and 8). */
export function sampleAdoptionChildren(at = new Date()) {
  return [
    { firstName: "Aaliyah", surname: "Sample", gender: "FEMALE", dateOfBirth: isoYearsAgo(4, 2, at) },
    { firstName: "Josiah", surname: "Sample", gender: "MALE", dateOfBirth: isoYearsAgo(2, 5, at) },
    { firstName: "Keisha", surname: "Sample", gender: "FEMALE", dateOfBirth: isoYearsAgo(6, 1, at) },
    { firstName: "Tyrese", surname: "Sample", gender: "MALE", dateOfBirth: isoYearsAgo(8, 4, at) },
  ];
}

export const SAMPLE_ADOPTION_CARE = {
  childCurrentCaregiver: "Sample Children's Home",
  caregiverRelationship: "No relation",
  childCurrentAddress: "3 Example Road, Albouystown, Georgetown",
  reasonForApplication: "We wish to give a child a stable, loving and permanent family home. (Sample text for the demo.)",
} as const;

/** Birth mother and father. "Country of birth, if not Guyana" and "Deceased" are left for the user. */
export function sampleBirthParents(at = new Date()) {
  return {
    mother: {
      firstName: "Natasha",
      middleName: "Ann",
      surname: "Sample",
      dateOfBirth: isoYearsAgo(29, 6, at),
      relationshipToApplicant: "No relation",
      lastKnownAddress: "Lot 7 Sample Dam, Mahaicony",
    },
    father: {
      firstName: "Marlon",
      middleName: "James",
      surname: "Sample",
      dateOfBirth: isoYearsAgo(32, 1, at),
      relationshipToApplicant: "No relation",
      lastKnownAddress: "Not known",
    },
  };
}

/** Doctor and examination date for a medical certificate (examined two weeks ago). */
export function sampleMedical(at = new Date()) {
  return { doctorName: "Dr. Anita Example", examinedOn: isoDaysAgo(14, at) };
}

// ── Licence application (src/app/applicant/apply/ApplyWizard.tsx) ──

export const SAMPLE_CENTRE = {
  centerName: "Little Steps Sample Day Care",
  city: "Georgetown",
  addressLine1: ADDRESS_KITTY,
} as const;

export const SAMPLE_CENTRE_CHILDREN = {
  proposedCapacity: "12",
  dayHours: "07:00 – 17:30",
  nightHours: "18:00 – 06:00",
} as const;

export const SAMPLE_OPERATOR = {
  contactPhone: "+592 600-0000",
  contactEmail: "centre.sample@example.com",
} as const;

// ── Childcare subsidy (src/app/parent/subsidy/apply/SubsidyApplyWizard.tsx) ──

export const SAMPLE_SUBSIDY_PARENT = {
  phone: "+592 600-0003",
  employer: "Sample Trading Ltd",
  jobTitle: "Sales clerk",
  hours: "40",
} as const;

/** Up to four children, all under the subsidy's age limit of 6 (aged 3, 1, 4 and 2). */
export function sampleSubsidyChildren(at = new Date()) {
  return [
    { firstName: "Jada", lastName: "Sample", dateOfBirth: isoYearsAgo(3, 2, at) },
    { firstName: "Malik", lastName: "Sample", dateOfBirth: isoYearsAgo(1, 6, at) },
    { firstName: "Zara", lastName: "Sample", dateOfBirth: isoYearsAgo(4, 9, at) },
    { firstName: "Elijah", lastName: "Sample", dateOfBirth: isoYearsAgo(2, 3, at) },
  ];
}
