import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { CASE_STAFF_ROLES, canStaffAccessRegion } from "@/lib/adoption";
import {
  CARE_TYPE_LABEL,
  REFERRAL_REASON_LABEL,
  REFERRAL_SOURCE_LABEL,
  REFERRAL_STATUS_LABEL,
  REFERRAL_STATUS_TONE,
  centreTypesFor,
  type ReferralStatus,
} from "@/lib/referrals";
import { searchLicensedCentres } from "@/lib/search";
import { regionLabel } from "@/lib/guyana";
import { fmtDate } from "@/lib/format";
import { audit } from "@/lib/compliance/audit";
import { Badge } from "@/components/ui/badge";
import { Facts } from "../../adoption/_ui";
import { ReferralActions } from "./ReferralActions";

export const dynamic = "force-dynamic";

export default async function ReferralDetail({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session || !CASE_STAFF_ROLES.includes(session.role)) notFound();
  const r = await prisma.childReferral.findUnique({ where: { id: params.id } });
  if (!r || !canStaffAccessRegion(session, r.regionId)) notFound();

  const h = headers();
  await audit({
    action: "READ",
    resourceType: "ChildReferral",
    resourceId: r.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    context: { reference: r.reference },
    ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent"),
    frameworks: ["NIST_AU-2"],
  });

  const [officer, centre, options] = await Promise.all([
    prisma.user.findUnique({ where: { id: r.referringOfficerId }, select: { name: true } }),
    r.facilityId ? prisma.facility.findUnique({ where: { id: r.facilityId }, select: { id: true, name: true, city: true } }) : null,
    r.status === "OPEN"
      ? Promise.all(centreTypesFor(r.careType).map((type) => searchLicensedCentres({ region: r.regionId, type }))).then((l) => l.flat())
      : Promise.resolve([]),
  ]);
  const status = r.status as ReferralStatus;

  return (
    <div className="space-y-6">
      <Link href="/regulator/referrals" className="btn-ghost -ml-3 text-brand-700">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        All referrals
      </Link>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={REFERRAL_STATUS_TONE[status]} dot>{REFERRAL_STATUS_LABEL[status]}</Badge>
          <Badge tone={r.careType === "NIGHT_CARE" ? "info" : "brand"}>{CARE_TYPE_LABEL[r.careType]}</Badge>
        </div>
        <h1 className="text-display-sm">{r.childFirstName} {r.childSurname}</h1>
        <p className="font-mono text-base text-muted">{r.reference}</p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-2 text-xl font-semibold">Referral</h2>
          <Facts
            rows={[
              ["Date of birth", fmtDate(r.childDateOfBirth)],
              ["Region", regionLabel(r.regionId)],
              ["Reason", REFERRAL_REASON_LABEL[r.reasonCategory]],
              ["Referred by", REFERRAL_SOURCE_LABEL[r.referrerSource]],
              ["Officer", officer?.name ?? "—"],
              ["Opened", fmtDate(r.createdAt)],
              ["Centre", centre ? `${centre.name}, ${centre.city}` : null],
              ["Placed", r.placedAt ? fmtDate(r.placedAt) : null],
              ["Closed", r.closedAt ? fmtDate(r.closedAt) : null],
              ["Note", r.note ? <span key="n" className="whitespace-pre-line font-normal">{r.note}</span> : null],
            ]}
          />
        </section>
        <ReferralActions
          referralId={r.id}
          status={status}
          careLabel={CARE_TYPE_LABEL[r.careType].toLowerCase()}
          centres={options.map((c) => ({ id: c.id, name: c.name, city: c.city, type: c.licenceTypeLabel, capacity: c.capacity }))}
        />
      </div>
    </div>
  );
}
