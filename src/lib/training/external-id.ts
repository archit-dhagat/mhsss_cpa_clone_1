import { randomBytes } from "node:crypto";

// Opaque learner id sent to the training provider (Coursera `externalId`).
// Random, never derived from a name, email, e-ID or national ID, so nothing
// about the person leaves the portal through it. Unique in CentreStaff.
export function newExternalId(): string {
  return `cpa-${randomBytes(12).toString("base64url")}`;
}
