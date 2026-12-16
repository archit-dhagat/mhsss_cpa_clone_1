import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { createSession, type Role } from "./session";

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function loginByEmail(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return null;
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return null;
  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role as Role,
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
  });
  return user;
}
