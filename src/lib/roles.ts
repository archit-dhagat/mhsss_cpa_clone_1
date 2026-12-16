import type { Role } from "./session";

// Guyana display meanings for the internal role codes. The internal codes
// are unchanged so existing layouts and the login flow keep working.
export const ROLE_LABEL_GY: Record<Role, string> = {
  APPLICANT: "Provider",
  REGULATOR: "CPA licensing officer",
  INSPECTOR: "Inspector",
  PARENT: "Parent / guardian",
  ADMIN: "MHSSS administrator",
};

/** Roles whose data access is limited to their covered regions. */
export const REGION_SCOPED_ROLES: readonly Role[] = ["REGULATOR", "INSPECTOR"];
