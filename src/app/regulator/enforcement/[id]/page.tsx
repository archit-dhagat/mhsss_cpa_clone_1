import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, AlertTriangle, Gavel } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { adverseActionScope } from "@/lib/scope";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtMoney } from "@/lib/format";

export default async function EnforcementDetail({ params }: { params: { id: string } }) {
  const session = (await getSession())!;
  const c = await prisma.adverseAction.findFirst({
    where: { id: params.id, ...adverseActionScope(session) },
    include: {
      facility: true,
      issuer: { select: { name: true } },
      findings: true,
    },
  });
  if (!c) notFound();

  return (
    <div className="space-y-6">
      <Link href="/regulator/enforcement" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-navy-900">
        <ChevronLeft className="h-4 w-4" /> Back to enforcement
      </Link>

      <div className="card">
        <div className="card-body">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Adverse action</div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                {c.caseNumber}
                <GenericBadge
                  tone={
                    c.category === "PREVENTION"
                      ? "info"
                      : c.category === "INTERMEDIATE"
                      ? "warn"
                      : "danger"
                  }
                >
                  {c.category}
                </GenericBadge>
                <GenericBadge tone={c.resolvedAt ? "success" : "warn"}>
                  {c.status.replace(/_/g, " ").toLowerCase()}
                </GenericBadge>
              </h1>
              <div className="text-sm text-slate-600 mt-1">
                Facility: <strong>{c.facility.name}</strong> · {c.facility.city}, {c.facility.state}
              </div>
              <div className="text-sm text-slate-600">
                Issued by: {c.issuer?.name ?? "—"} · {fmtDate(c.createdAt)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Action</div>
              <div className="font-bold text-lg">{c.actionType.replace(/_/g, " ").toLowerCase()}</div>
              <div className="text-xs text-slate-500 mt-1">
                Violation Class {c.violationClass} · History Level {c.historyLevel}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="card">
            <div className="card-header"><h3 className="font-bold">Findings</h3></div>
            <div className="card-body">
              <ul className="space-y-3">
                {c.findings.map((f) => (
                  <li key={f.id} className="border-l-4 border-l-amber-400 bg-amber-50 px-4 py-3 rounded">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-700 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="text-sm font-mono text-amber-900">{f.ruleCode}</div>
                        <div className="text-sm text-slate-800 mt-0.5">{f.description}</div>
                      </div>
                      <GenericBadge tone={f.severity === "D" ? "danger" : f.severity === "C" ? "warn" : "info"}>
                        Class {f.severity}
                      </GenericBadge>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Hearing info */}
          {(c.appealFiledAt || c.hearingScheduledAt) && (
            <div className="card">
              <div className="card-header">
                <h3 className="font-bold flex items-center gap-2">
                  <Gavel className="h-4 w-4" /> Appeal & hearing
                </h3>
              </div>
              <div className="card-body grid grid-cols-2 gap-4 text-sm">
                <Pair label="Appeal filed" v={fmtDate(c.appealFiledAt)} />
                <Pair label="Hearing scheduled" v={fmtDate(c.hearingScheduledAt)} />
                <Pair label="Hearing outcome" v={c.hearingOutcome ?? "—"} />
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="card">
            <div className="card-header"><h3 className="font-bold">Fine details</h3></div>
            <div className="card-body space-y-3 text-sm">
              <Pair label="Amount" v={c.fineAmount != null ? fmtMoney(c.fineAmount) : "—"} />
              <Pair label="Due" v={fmtDate(c.fineDueAt)} />
              <Pair label="Paid" v={fmtDate(c.finePaidAt)} />
            </div>
          </div>
          <div className="card">
            <div className="card-header"><h3 className="font-bold">Timeline</h3></div>
            <div className="card-body">
              <ol className="relative border-l border-slate-200 ml-3 space-y-3">
                <li className="ml-3">
                  <span className="absolute -left-[5px] h-2 w-2 rounded-full bg-amber-500" />
                  <div className="text-xs text-slate-500">{fmtDate(c.createdAt)}</div>
                  <div className="text-sm font-medium">Action initiated</div>
                </li>
                {c.appealFiledAt && (
                  <li className="ml-3">
                    <span className="absolute -left-[5px] h-2 w-2 rounded-full bg-sky-500" />
                    <div className="text-xs text-slate-500">{fmtDate(c.appealFiledAt)}</div>
                    <div className="text-sm font-medium">Appeal filed</div>
                  </li>
                )}
                {c.hearingScheduledAt && (
                  <li className="ml-3">
                    <span className="absolute -left-[5px] h-2 w-2 rounded-full bg-purple-500" />
                    <div className="text-xs text-slate-500">{fmtDate(c.hearingScheduledAt)}</div>
                    <div className="text-sm font-medium">OSAH hearing scheduled</div>
                  </li>
                )}
                {c.resolvedAt && (
                  <li className="ml-3">
                    <span className="absolute -left-[5px] h-2 w-2 rounded-full bg-emerald-500" />
                    <div className="text-xs text-slate-500">{fmtDate(c.resolvedAt)}</div>
                    <div className="text-sm font-medium">Resolved</div>
                  </li>
                )}
              </ol>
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
