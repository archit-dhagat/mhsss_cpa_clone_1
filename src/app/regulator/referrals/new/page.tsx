import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/session";
import { CASE_STAFF_ROLES } from "@/lib/adoption";
import { REGIONS } from "@/lib/guyana";
import { NewReferralForm } from "./NewReferralForm";

export default async function NewReferralPage() {
  const session = await getSession();
  if (!session || !CASE_STAFF_ROLES.includes(session.role)) notFound();
  const regions = REGIONS.filter((r) => session.role === "ADMIN" || session.regionIds.includes(r.id)).map((r) => ({
    id: r.id,
    number: r.number,
    name: r.name,
  }));
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Link href="/regulator/referrals" className="btn-ghost -ml-3 text-brand-700">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        All referrals
      </Link>
      <h1 className="text-display-sm">New referral</h1>
      <NewReferralForm regions={regions} />
    </div>
  );
}
