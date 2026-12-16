import { pageSession } from "@/app/regulator/_lib/session";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { adverseActionScope } from "@/lib/scope";
import { fmtDate, fmtMoney } from "@/lib/format";
import { regionLabel } from "@/lib/guyana";
import { Badge } from "@/components/ui/badge";
import { actionLabel, caseStatusLabel } from "../labels";

export const dynamic = "force-dynamic";

export default async function ComplianceCase({ params }: { params: { id: string } }) {
  const session = await pageSession();
  const c = await prisma.adverseAction.findFirst({
    where: { id: params.id, ...adverseActionScope(session) },
    include: { facility: true, issuer: { select: { name: true } }, findings: true },
  });
  if (!c) notFound();

  return (
    <div className="space-y-6">
      <Link
        href="/regulator/enforcement"
        className="inline-flex min-h-[3rem] items-center gap-1 text-base font-medium text-brand-700 hover:underline"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Compliance
      </Link>

      <header className="card">
        <div className="card-body space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold sm:text-3xl">{c.facility.name}</h1>
              <p className="mt-1 text-base text-muted">
                {c.caseNumber} · {regionLabel(c.facility.regionId)}
              </p>
            </div>
            <Badge tone={c.resolvedAt ? "success" : c.status === "APPEAL_PENDING" ? "info" : "warn"} dot>
              {caseStatusLabel(c.status)}
            </Badge>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Fact label="Action" value={actionLabel(c.actionType)} />
            <Fact label="Issued" value={`${fmtDate(c.createdAt)}${c.issuer?.name ? ` · ${c.issuer.name}` : ""}`} />
            <Fact label="Fine" value={c.fineAmount ? fmtMoney(c.fineAmount) : "—"} />
            <Fact label={c.finePaidAt ? "Fine paid" : "Fine due"} value={fmtDate(c.finePaidAt ?? c.fineDueAt)} />
            {c.appealFiledAt && <Fact label="Appeal filed" value={fmtDate(c.appealFiledAt)} />}
            {c.hearingScheduledAt && <Fact label="Hearing" value={fmtDate(c.hearingScheduledAt)} />}
            {c.resolvedAt && <Fact label="Resolved" value={fmtDate(c.resolvedAt)} />}
          </dl>
        </div>
      </header>

      <section className="card overflow-hidden" aria-label="Findings">
        <div className="border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-lg font-semibold">Findings</h2>
        </div>
        {c.findings.length === 0 ? (
          <p className="px-5 py-5 text-base text-muted sm:px-6">None recorded.</p>
        ) : (
          <ul className="divide-y divide-line">
            {c.findings.map((f) => (
              <li key={f.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
                <p className="text-base text-ink-700">{f.description}</p>
                <Badge tone={f.severity === "C" || f.severity === "D" ? "danger" : "warn"} size="sm">
                  {f.severity === "C" || f.severity === "D" ? "Serious" : "Needs correction"}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-base text-foreground">{value}</dd>
    </div>
  );
}
