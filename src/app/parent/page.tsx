import Link from "next/link";
import { Plus, ChevronRight, Users, DollarSign, Calendar, Search, FileText, HelpCircle } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtMoney } from "@/lib/format";
import { humanStatus } from "@/lib/statuses";

export default async function ParentDashboard() {
  const session = (await getSession())!;

  const apps = await prisma.capsApplication.findMany({
    where: { applicantId: session.userId },
    orderBy: { updatedAt: "desc" },
    include: {
      children: true,
      scholarships: { include: { facility: true } },
    },
  });

  const active = apps.find((a) => a.status === "APPROVED");

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">Welcome, {session.name.split(" ")[0]}</h1>
          <p className="text-slate-600 mt-1">
            Manage your family child-care subsidy and find a quality provider near you.
          </p>
        </div>
        {!active && (
          <Link href="/parent/caps/apply" className="btn-accent">
            <Plus className="h-4 w-4" /> Apply for subsidy
          </Link>
        )}
      </div>

      {active && (
        <section>
          <h2 className="text-lg font-bold mb-3">Active subsidy</h2>
          <div className="card">
            <div className="card-body">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                    Case #{active.caseNumber}
                  </div>
                  <div className="text-xl font-bold mt-0.5">Family subsidy — Approved</div>
                  <div className="text-sm text-slate-600 mt-1">
                    Certified through {fmtDate(active.certifiedUntil)} ·{" "}
                    {active.children.length} child{active.children.length === 1 ? "" : "ren"}
                  </div>
                </div>
                <Link
                  href={`/parent/caps/${active.id}`}
                  className="btn-outline"
                >
                  Open case <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-6">
                <Stat
                  icon={<Users className="h-4 w-4" />}
                  label="Children covered"
                  value={String(active.children.length)}
                />
                <Stat
                  icon={<DollarSign className="h-4 w-4" />}
                  label="Family fee (monthly)"
                  value={fmtMoney(active.familyFeeMonthly ?? 0)}
                />
                <Stat
                  icon={<Calendar className="h-4 w-4" />}
                  label="Recertify by"
                  value={fmtDate(active.certifiedUntil)}
                />
              </div>

              {active.scholarships.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-200">
                  <div className="text-sm font-semibold text-slate-700 mb-2">Scholarships</div>
                  <ul className="space-y-2">
                    {active.scholarships.map((s) => (
                      <li
                        key={s.id}
                        className="flex justify-between items-center bg-slate-50 rounded px-3 py-2 text-sm"
                      >
                        <div>
                          <div className="font-medium text-navy-900">{s.childName}</div>
                          <div className="text-xs text-slate-600">
                            at {s.facility?.name} · {s.scheduleType.replace("_", " ").toLowerCase()}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold">{fmtMoney(s.weeklyRate)}/wk</div>
                          {s.qrUpliftPct > 0 && (
                            <div className="text-xs text-emerald-700">+{s.qrUpliftPct}% centre of excellence uplift</div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold mb-3">Applications</h2>
        {apps.length === 0 ? (
          <div className="card overflow-hidden">
            <div className="card-body bg-gradient-to-br from-emerald-50 to-white border-b border-slate-100">
              <h3 className="text-xl font-bold text-navy-900">Get help paying for child care</h3>
              <p className="text-sm text-slate-700 mt-1 max-w-2xl">
                Eligible families can apply for the state child-care subsidy. Most decisions are
                made within 30 days. While you wait, you can already start looking for a quality
                provider nearby.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/parent/caps/apply" className="btn-accent">
                  <Plus className="h-4 w-4" /> Apply for subsidy
                </Link>
                <Link href="/search" className="btn-outline">
                  <Search className="h-4 w-4" /> Find a provider
                </Link>
                <Link href="/parent/help" className="btn-ghost">
                  <HelpCircle className="h-4 w-4" /> How it works
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Case #</th>
                  <th>Status</th>
                  <th>Household size</th>
                  <th>SMI %</th>
                  <th>Family fee</th>
                  <th>Submitted</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.id}>
                    <td className="font-mono text-xs">{a.caseNumber}</td>
                    <td>
                      <GenericBadge tone={tone(a.status)}>{humanStatus(a.status)}</GenericBadge>
                    </td>
                    <td>{a.householdSize}</td>
                    <td>{a.smiPercent}%</td>
                    <td>{a.familyFeeMonthly != null ? fmtMoney(a.familyFeeMonthly) : "—"}</td>
                    <td className="text-slate-500">{fmtDate(a.submittedAt)}</td>
                    <td className="text-right">
                      <Link
                        href={`/parent/caps/${a.id}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline"
                      >
                        Open <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1">
        {icon} {label}
      </div>
      <div className="font-bold text-navy-900 mt-1 text-lg">{value}</div>
    </div>
  );
}

function tone(status: string): "info" | "success" | "warn" | "danger" | "neutral" {
  if (status === "APPROVED") return "success";
  if (status === "DENIED") return "danger";
  if (status === "DOCS_REQUESTED") return "warn";
  if (status === "SUBMITTED" || status === "UNDER_REVIEW") return "info";
  return "neutral";
}
