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

/**
 * Where each role lands after sign-in ("Go to my dashboard"). A fixed
 * allow-list keyed by the verified session role, so the link can never be
 * steered by user input. ADMIN lands on the licensing console, as before;
 * the admin settings at /admin are one click from there.
 */
export const ROLE_HOME: Record<Role, string> = {
  APPLICANT: "/applicant",
  REGULATOR: "/regulator",
  INSPECTOR: "/inspector",
  PARENT: "/parent",
  ADMIN: "/regulator",
};

/** Home path for a role; unknown values fall back to the public home page. */
export function homeFor(role: string): string {
  return Object.prototype.hasOwnProperty.call(ROLE_HOME, role) ? ROLE_HOME[role as Role] : "/";
}

/**
 * The display-safe slice of a session for the public header: no user id,
 * email, regions or token. Built on the server from a verified session.
 */
export interface PublicAccount {
  firstName: string;
  initials: string;
  roleLabel: string;
  homeHref: string;
}

export function toPublicAccount(s: { name: string; role: Role }): PublicAccount {
  const parts = s.name.trim().split(/\s+/).filter(Boolean);
  const firstName = (parts[0] ?? "Account").slice(0, 40);
  const initials =
    ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
  return { firstName, initials, roleLabel: ROLE_LABEL_GY[s.role], homeHref: homeFor(s.role) };
}
