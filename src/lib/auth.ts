import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { createSession, type Role } from "./session";

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * bcrypt hash of a random throwaway value, compared against when the email
 * is unknown so a failed sign-in takes the same time either way and the
 * response time does not reveal which emails have accounts.
 */
const TIMING_DUMMY_HASH = "$2a$10$CwTycUXWue0Thq9StjUM0uJ8.6b5Ny1bW1q7G6q2lQf6F5ah0bS1e";

export async function loginByEmail(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { coverageRegions: { select: { id: true } } },
  });
  if (!user) {
    await verifyPassword(password, TIMING_DUMMY_HASH).catch(() => false);
    return null;
  }
  // Compare first, then check the account state, so an invited or disabled
  // account takes the same time and gets the same answer as a wrong password.
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok || user.status !== "ACTIVE") return null;
  const role = user.role as Role;
  // Staff see the regions they cover; fall back to their home region.
  const covered = user.coverageRegions.map((r) => r.id);
  const regionIds =
    role === "REGULATOR" || role === "INSPECTOR"
      ? covered.length > 0
        ? covered
        : user.regionId
        ? [user.regionId]
        : []
      : [];
  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role,
    regionId: user.regionId,
    regionIds,
  });
  return user;
}

export async function registerApplicant(email: string, password: string, name: string) {
  return registerUser(email, password, name, "APPLICANT");
}

export async function registerUser(
  email: string,
  password: string,
  name: string,
  role: "APPLICANT" | "PARENT"
) {
  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) throw new Error("Email already registered");
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash,
      name,
      role,
    },
  });
  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role,
    regionId: null,
    regionIds: [],
  });
  return user;
}
