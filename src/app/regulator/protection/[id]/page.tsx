import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { CASE_STAFF_ROLES, canStaffAccessRegion } from "@/lib/adoption";
import { PROTECTION_CATEGORY, PROTECTION_SOURCE, PROTECTION_STATUS, RISK_LEVEL } from "@/lib/protection";
import { regionLabel } from "@/lib/guyana";
import { fmtDate } from "@/lib/format";
import { audit } from "@/lib/compliance/audit";
import { Badge } from "@/components/ui/badge";
import { Facts } from "../../adoption/_ui";
import { ViewOnlyBanner } from "../_banner";

export const dynamic = "force-dynamic";

export default async function ProtectionCaseDetail({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session || !CASE_STAFF_ROLES.includes(session.role)) notFound();
  const c = await prisma.protectionCase.findUnique({ where: { id: params.id } });
  if (!c || !canStaffAccessRegion(session, c.regionId)) notFound();

  const h = headers();
  await audit({
    action: "READ",
    resourceType: "ProtectionCase",
    resourceId: c.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    context: { reference: c.reference },
    ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent"),
    frameworks: ["NIST_AU-2"],
  });

  const st = PROTECTION_STATUS[c.status];
  const risk = RISK_LEVEL[c.riskLevel];
  return (
    <div className="space-y-6">
      <Link href="/regulator/protection" className="btn-ghost -ml-3 text-brand-700">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        All cases
      </Link>
      <ViewOnlyBanner />
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {st && <Badge tone={st.tone} dot>{st.label}</Badge>}
          {risk && <Badge tone={risk.tone}>Risk: {risk.label}</Badge>}
        </div>
        <h1 className="text-display-sm">{c.childFirstName} {c.childSurname}</h1>
        <p className="font-mono text-base text-muted">{c.reference}</p>
      </header>
      <section className="card max-w-3xl p-5 sm:p-6">
        <h2 className="mb-2 text-xl font-semibold">Summary</h2>
        <Facts
          rows={[
            ["Age", `${c.ageYears}`],
            ["Region", regionLabel(c.regionId)],
            ["Concern", PROTECTION_CATEGORY[c.category]?.label ?? c.category],
            ["Reported by", PROTECTION_SOURCE[c.source]?.label ?? c.source],
            ["Reported", fmtDate(c.reportedAt)],
            ["Officer", c.officerName],
            ["Latest", <span key="s" className="font-normal">{c.summary}</span>],
          ]}
        />
      </section>
    </div>
  );
}
