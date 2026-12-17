// Staff account constants shared by the admin Users pages and API.
// Pure (no Prisma) so client components can import it.

export const STAFF_ROLES = ["REGULATOR", "INSPECTOR", "ADMIN"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  REGULATOR: "CPA licensing officer",
  INSPECTOR: "Inspector",
  ADMIN: "Administrator",
};

export const USER_STATUSES = ["ACTIVE", "INVITED", "DISABLED"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: "Active",
  INVITED: "Invited",
  DISABLED: "Disabled",
};

export const USER_STATUS_TONE: Record<UserStatus, "success" | "info" | "neutral"> = {
  ACTIVE: "success",
  INVITED: "info",
  DISABLED: "neutral",
};

export function isStaffRole(v: unknown): v is StaffRole {
  return typeof v === "string" && (STAFF_ROLES as readonly string[]).includes(v);
}

export function isUserStatus(v: unknown): v is UserStatus {
  return typeof v === "string" && (USER_STATUSES as readonly string[]).includes(v);
}

/** Officers and inspectors act only on the regions they cover; administrators cover all. */
export function roleNeedsRegions(role: string): boolean {
  return role === "REGULATOR" || role === "INSPECTOR";
}
