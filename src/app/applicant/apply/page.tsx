import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { ApplyWizard } from "./ApplyWizard";

export const metadata: Metadata = { title: "Apply for a licence" };
export const dynamic = "force-dynamic";

export default async function ApplyPage() {
  const regions = await prisma.region.findMany({
    orderBy: { number: "asc" },
    select: { id: true, number: true, name: true },
  });
  return (
    <div className="mx-auto w-full max-w-4xl">
      <h1 className="mb-6 text-display-sm">Apply for a licence</h1>
      <ApplyWizard regions={regions} />
    </div>
  );
}
