import type { Metadata } from "next";
import { REGIONS } from "@/lib/guyana";
import { getSession } from "@/lib/session";
import { AdoptionWizard } from "./AdoptionWizard";

export const metadata: Metadata = { title: "Apply to adopt or foster" };
export const dynamic = "force-dynamic";

// Online version of CPA Form A (Application for Adoption) with Form B
// medical certificates recorded by file name. The layout (FamilyGate)
// only renders this for a signed-in parent / guardian.
export default async function AdoptionApplyPage({ searchParams }: { searchParams: { type?: string } }) {
  const session = await getSession();
  if (!session || session.role !== "PARENT") return null; // FamilyGate shows the sign-in prompt
  const t = searchParams.type?.toLowerCase();
  const initialType = t === "adoption" ? "ADOPTION" : t === "foster" ? "FOSTER" : undefined;
  return (
    <div className="mx-auto w-full max-w-4xl">
      <h1 className="mb-6 text-display-sm">Apply to adopt or foster</h1>
      <AdoptionWizard regions={REGIONS.map((r) => ({ id: r.id, number: r.number, name: r.name }))} initialType={initialType} userId={session.userId} />
    </div>
  );
}
