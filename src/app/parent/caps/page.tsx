import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";

// Quick redirect helper: if there's an active subsidy case, jump straight to it.
export default async function ParentCapsIndex() {
  const session = (await getSession())!;
  const c = await prisma.capsApplication.findFirst({
    where: { applicantId: session.userId },
    orderBy: { updatedAt: "desc" },
  });
  if (c) redirect(`/parent/caps/${c.id}`);
  redirect("/parent/caps/apply");
}
