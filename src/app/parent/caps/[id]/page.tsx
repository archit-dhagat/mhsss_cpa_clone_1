import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Users, Calendar, DollarSign, FileCheck, AlertCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtMoney } from "@/lib/format";
import { PRIORITY_GROUP_LABEL } from "@/lib/reference";
import { humanStatus } from "@/lib/statuses";
import { AddChildButton } from "./AddChildButton";

export default async function CapsCaseDetail({ params }: { params: { id: string } }) {
  const session = (await getSession())!;
  const c = await prisma.capsApplication.findFirst({
    where: { id: params.id, applicantId: session.userId },
    include: {
      children: true,
      scholarships: { include: { facility: true } },
    },
  });
  if (!c) notFound();

  return (
    <div className="space-y-6">
      <Link href="/parent" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-navy-900">
        <ChevronLeft className="h-4 w-4" /> Back to dashboard
      </Link>

      <div className="card">
        <div className="card-body">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                Family subsidy case
              </div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                #{c.caseNumber}
                <GenericBadge tone={c.status === "APPROVED" ? "success" : c.status === "DENIED" ? "danger" : "info"}>
                  {humanStatus(c.status)}
                </GenericBadge>
              </h1>
              <div className="text-sm text-slate-600 mt-1">
                Submitted {fmtDate(c.submittedAt)}
                {c.decidedAt && ` · Decided ${fmtDate(c.decidedAt)}`}
                {c.certifiedUntil && ` · Certified through ${fmtDate(c.certifiedUntil)}`}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Eligibility summary */}
          <div className="card">
            <div className="card-header"><h3 className="font-bold">Eligibility summary</h3></div>
            <div className="card-body grid grid-cols-2 gap-4 text-sm">
              <Pair label="Household size" v={String(c.householdSize)} />
              <Pair label="Monthly income" v={fmtMoney(c.monthlyIncome)} />
              <Pair label="State Median Income %" v={`${c.smiPercent}%`} />
              <Pair label="Activity" v={`${c.activityType ?? "—"} · ${c.activityHoursPerWeek} hr/wk`} />
              <Pair label="Priority group" v={c.priorityGroup ? PRIORITY_GROUP_LABEL[c.priorityGroup] : "—"} />
              <Pair label="County" v={c.county ?? "—"} />
              <Pair
                label="Citizenship verified"
                v={c.citizenshipVerified ? "Yes (SAVE)" : "Pending"}
              />
              <Pair
                label="Immunization verified"
                v={c.immunizationVerified ? "Yes" : "Pending"}
              />
              <Pair label="Family fee (monthly)" v={c.familyFeeMonthly != null ? fmtMoney(c.familyFeeMonthly) : "—"} />
              <Pair label="Certified through" v={fmtDate(c.certifiedUntil)} />
            </div>
          </div>

          {/* Children */}
          <div className="card">
            <div className="card-header flex items-center justify-between">
              <h3 className="font-bold">Children ({c.children.length})</h3>
              {c.status !== "CLOSED" &&
                c.status !== "DENIED" &&
                c.status !== "WITHDRAWN" && <AddChildButton caseId={c.id} />}
            </div>
            <div className="card-body">
              {c.children.length === 0 ? (
                <div className="text-sm text-slate-500 italic">
                  No children on this case yet. Click <strong>Add child</strong> to register one.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {c.children.map((ch) => (
                    <li key={ch.id} className="py-2 flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-navy-100 text-navy-900 flex items-center justify-center font-bold">
                        {ch.firstName[0]}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">
                          {ch.firstName} {ch.lastName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {ch.ageGroup.replace("_", " ").toLowerCase()} · DOB{" "}
                          {fmtDate(ch.dateOfBirth)}
                        </div>
                      </div>
                      {ch.hasDisability && <GenericBadge tone="info">Disability</GenericBadge>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Scholarships */}
          {c.scholarships.length > 0 && (
            <div className="card">
              <div className="card-header"><h3 className="font-bold">Scholarships</h3></div>
              <div className="card-body">
                <ul className="space-y-3">
                  {c.scholarships.map((s) => (
                    <li key={s.id} className="border border-slate-200 rounded-lg p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium text-navy-900">{s.childName}</div>
                          <div className="text-xs text-slate-500 mt-0.5">at {s.facility?.name}</div>
                          <div className="text-xs text-slate-600 mt-1">
                            {s.scheduleType.replace(/_/g, " ").toLowerCase()} · effective {fmtDate(s.effectiveAt)} – {fmtDate(s.endsAt)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-lg">{fmtMoney(s.weeklyRate)}/wk</div>
                          {s.qrUpliftPct > 0 && (
                            <GenericBadge tone="success">+{s.qrUpliftPct}% centre of excellence uplift</GenericBadge>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="card">
            <div className="card-header"><h3 className="font-bold">What's next</h3></div>
            <div className="card-body space-y-3 text-sm">
              {c.status === "APPROVED" ? (
                <>
                  <NextItem icon={<FileCheck className="h-4 w-4 text-emerald-600" />} title="Eligibility approved" body="Your family subsidy is active." />
                  <NextItem icon={<DollarSign className="h-4 w-4 text-amber-600" />} title="Pay family fee monthly" body="Pay your family fee directly to your provider." />
                  <NextItem icon={<Calendar className="h-4 w-4 text-sky-600" />} title="Redetermination" body={`Recertify by ${fmtDate(c.certifiedUntil)}.`} />
                </>
              ) : c.status === "SUBMITTED" || c.status === "UNDER_REVIEW" ? (
                <>
                  <NextItem icon={<AlertCircle className="h-4 w-4 text-sky-600" />} title="Eligibility decision pending" body="A case manager is reviewing your application — typically 7–30 days." />
                </>
              ) : (
                <NextItem icon={<AlertCircle className="h-4 w-4 text-slate-400" />} title="No further action" body="" />
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Pair({ label, v }: { label: string; v: string }) {
  return (
    <div className="border-b border-slate-100 pb-2 last:border-0">
      <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
      <dd className="mt-0.5 text-slate-800">{v}</dd>
    </div>
  );
}

function NextItem({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5 flex-shrink-0">{icon}</div>
      <div>
        <div className="font-semibold">{title}</div>
        {body && <div className="text-slate-600">{body}</div>}
      </div>
    </div>
  );
}
