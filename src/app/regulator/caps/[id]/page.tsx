import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtMoney } from "@/lib/format";
import { PRIORITY_GROUP_LABEL } from "@/lib/reference";
import { CapsCaseActions } from "./CapsCaseActions";

export default async function CapsCaseDetail({ params }: { params: { id: string } }) {
  const c = await prisma.capsApplication.findUnique({
    where: { id: params.id },
    include: {
      applicant: true,
      children: true,
      scholarships: { include: { facility: true } },
    },
  });
  if (!c) notFound();

  return (
    <div className="space-y-6">
      <Link href="/regulator/caps" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-navy-900">
        <ChevronLeft className="h-4 w-4" /> Back to subsidy cases
      </Link>

      <div className="card">
        <div className="card-body">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Case</div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                #{c.caseNumber}
                <GenericBadge tone={c.status === "APPROVED" ? "success" : c.status === "DENIED" ? "danger" : "info"}>
                  {c.status.replace(/_/g, " ")}
                </GenericBadge>
              </h1>
              <div className="text-sm text-slate-600 mt-1">
                Applicant: <strong>{c.applicant.name}</strong> ({c.applicant.email}) ·{" "}
                {c.children.length} child{c.children.length === 1 ? "" : "ren"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <CapsCaseActions caseId={c.id} status={c.status} />

      <div className="grid grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header"><h3 className="font-bold">Eligibility inputs</h3></div>
          <div className="card-body grid grid-cols-2 gap-3 text-sm">
            <Pair label="Household size" v={String(c.householdSize)} />
            <Pair label="Monthly income" v={fmtMoney(c.monthlyIncome)} />
            <Pair label="State Median Income %" v={`${c.smiPercent}%`} highlight={c.smiPercent < 85 ? "ok" : "warn"} />
            <Pair label="Activity" v={`${c.activityType ?? "—"} · ${c.activityHoursPerWeek} hr/wk`} highlight={c.activityHoursPerWeek >= 24 || !!c.priorityGroup ? "ok" : "warn"} />
            <Pair label="Priority group" v={c.priorityGroup ? PRIORITY_GROUP_LABEL[c.priorityGroup] : "—"} />
            <Pair label="County" v={c.county ?? "—"} />
            <Pair label="Citizenship verified" v={c.citizenshipVerified ? "Yes (SAVE)" : "Pending"} highlight={c.citizenshipVerified ? "ok" : "warn"} />
            <Pair label="Immunization verified" v={c.immunizationVerified ? "Yes" : "Pending"} highlight={c.immunizationVerified ? "ok" : "warn"} />
            <Pair label="Submitted" v={fmtDate(c.submittedAt)} />
            <Pair label="Decision date" v={fmtDate(c.decidedAt)} />
            <Pair label="Family fee (computed)" v={c.familyFeeMonthly != null ? fmtMoney(c.familyFeeMonthly) : "—"} />
            <Pair label="Certified through" v={fmtDate(c.certifiedUntil)} />
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3 className="font-bold">Children</h3></div>
          <div className="card-body">
            <ul className="divide-y divide-slate-100">
              {c.children.map((ch) => (
                <li key={ch.id} className="py-2 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-navy-100 text-navy-900 flex items-center justify-center font-bold">
                    {ch.firstName[0] || "—"}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{ch.firstName} {ch.lastName}</div>
                    <div className="text-xs text-slate-500">
                      {ch.ageGroup.replace("_", " ").toLowerCase()} · DOB {fmtDate(ch.dateOfBirth)}
                    </div>
                  </div>
                  {ch.hasDisability && <GenericBadge tone="info">Disability</GenericBadge>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {c.scholarships.length > 0 && (
        <div className="card">
          <div className="card-header"><h3 className="font-bold">Scholarships issued</h3></div>
          <div className="card-body">
            <ul className="space-y-3">
              {c.scholarships.map((s) => (
                <li key={s.id} className="border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-navy-900">{s.childName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">at {s.facility?.name}</div>
                    <div className="text-xs text-slate-600 mt-1">
                      {s.scheduleType.replace(/_/g, " ").toLowerCase()} · {fmtDate(s.effectiveAt)} – {fmtDate(s.endsAt)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-lg">{fmtMoney(s.weeklyRate)}/wk</div>
                    {s.qrUpliftPct > 0 && (
                      <GenericBadge tone="success">+{s.qrUpliftPct}% centre of excellence uplift</GenericBadge>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function Pair({
  label,
  v,
  highlight,
}: {
  label: string;
  v: string;
  highlight?: "ok" | "warn";
}) {
  return (
    <div className="border-b border-slate-100 pb-2 last:border-0">
      <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
      <dd
        className={[
          "mt-0.5",
          highlight === "ok" ? "text-emerald-700 font-semibold" : "",
          highlight === "warn" ? "text-amber-700 font-semibold" : "",
          !highlight ? "text-slate-800" : "",
        ].join(" ")}
      >
        {v}
      </dd>
    </div>
  );
}
