import { phoneError } from "@/lib/phone";

/** Limits shared by the licence wizard and POST /api/applications. */
export const CENTRE_NAME_MAX = 120;
export const CAPACITY_MAX = 1000;

export const CENTRE_NAME_TOO_LONG = `Centre name must be ${CENTRE_NAME_MAX} characters or fewer.`;
export const CAPACITY_TOO_HIGH = `Number of children must be ${CAPACITY_MAX.toLocaleString("en-US")} or fewer.`;
export const NETWORK_ERROR = "We could not save your application. Check your connection and try again.";

export interface LicenceAnswers {
  licenseType: string | "";
  centerName: string;
  regionId: string;
  city: string;
  addressLine1: string;
  proposedCapacity: string;
  ages: string[];
  contactPhone: string;
  contactEmail: string;
}

/** A problem on one step. `field` is the input id to mark, when there is one. */
export interface StepProblem {
  field?: string;
  message: string;
}

/** The first problem on wizard step `i`, or undefined if the step is complete. */
export function validateLicenceStep(i: number, d: LicenceAnswers): StepProblem | undefined {
  if (i === 0 && !d.licenseType) return { message: "Choose a type of care." };
  if (i === 1) {
    if (!d.centerName.trim()) return { field: "w-name", message: "Enter the centre name." };
    if (d.centerName.trim().length > CENTRE_NAME_MAX) return { field: "w-name", message: CENTRE_NAME_TOO_LONG };
    if (!d.regionId) return { field: "w-region", message: "Choose a region." };
    if (!d.city.trim()) return { field: "w-city", message: "Enter the town or village." };
    if (!d.addressLine1.trim()) return { field: "w-address", message: "Enter the address." };
  }
  if (i === 2) {
    const n = Number(d.proposedCapacity);
    if (!d.proposedCapacity.trim() || !Number.isInteger(n) || n < 1)
      return { field: "w-capacity", message: "Enter how many children you can care for." };
    if (n > CAPACITY_MAX) return { field: "w-capacity", message: CAPACITY_TOO_HIGH };
    if (d.ages.length === 0) return { field: "w-ages", message: "Choose at least one age group." };
  }
  if (i === 3) {
    const pe = phoneError(d.contactPhone);
    if (pe) return { field: "w-phone", message: `${pe}.` };
    if (d.contactEmail && !/^\S+@\S+\.\S+$/.test(d.contactEmail.trim()))
      return { field: "w-email", message: "Check the email address." };
  }
  return undefined;
}

/** Server field name → wizard step and input id, so a server rejection lands on the right field. */
const SERVER_FIELDS: Record<string, { step: number; field: string }> = {
  centerName: { step: 1, field: "w-name" },
  regionId: { step: 1, field: "w-region" },
  city: { step: 1, field: "w-city" },
  addressLine1: { step: 1, field: "w-address" },
  proposedCapacity: { step: 2, field: "w-capacity" },
  proposedAges: { step: 2, field: "w-ages" },
  contactPhone: { step: 3, field: "w-phone" },
  contactEmail: { step: 3, field: "w-email" },
};

/** An error the server answered with (as opposed to a network failure). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string[] | undefined> = {}
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * What to show when saving fails: the server's own message (and the field it names) when it
 * answered, the connection message only when the request never got an answer.
 */
export function saveErrorFor(e: unknown): StepProblem & { step?: number } {
  if (!(e instanceof ApiError)) return { message: NETWORK_ERROR };
  for (const [name, msgs] of Object.entries(e.fields)) {
    const at = SERVER_FIELDS[name];
    const msg = msgs?.find(Boolean);
    if (at && msg) return { step: at.step, field: at.field, message: msg };
  }
  return { message: e.message && e.message !== "Request failed" ? e.message : "We could not save your application. Check your answers and try again." };
}
