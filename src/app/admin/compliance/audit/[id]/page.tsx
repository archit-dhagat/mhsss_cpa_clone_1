import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtDateTime } from "@/lib/format";
import { CLASSIFICATION_LABEL, CLASSIFICATION_TONE, type Classification } from "@/lib/compliance/classification";
import { ROLE_LABEL_GY } from "@/lib/roles";
import type { Role } from "@/lib/session";
import { SubPageHeader, plain } from "../../_lib/SubPage";
import { OUTCOME, actionLabel, resourceLabel } from "../../_lib/audit-labels";

export const dynamic = "force-dynamic";

function parse(text: string | null): Record<string, unknown> | null {
  if (!text) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : { value: v };
  } catch {
    return { value: text };
  }
}

function show(v: unknown): string {
  if (v === undefined) return "—";
  if (v === null) return "none";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

/** "feesKept" → "Fees kept". */
function fieldLabel(k: string): string {
  return plain(k.replace(/([a-z])([A-Z])/g, "$1_$2"));
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-base text-foreground">{children}</dd>
    </div>
  );
}

export default async function AuditEventPage({ params }: { params: { id: string } }) {
  const r = await prisma.auditLog.findUnique({ where: { id: params.id } });
  if (!r) notFound();

  const before = parse(r.beforeJson);
  const after = parse(r.afterJson);
  const context = parse(r.contextJson);
  const reason = typeof context?.reason === "string" ? context.reason : null;
  const keys = Array.from(new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]));
  const out = OUTCOME[r.outcome];
  const cls = r.classification as Classification;
  const otherContext = context ? Object.entries(context).filter(([k]) => k !== "reason") : [];

  return (
    <div className="space-y-6">
      <SubPageHeader title={actionLabel(r.action)}>
        <Badge tone={out?.tone ?? "neutral"} dot>
          {out?.label ?? plain(r.outcome)}
        </Badge>
      </SubPageHeader>

      <section className="card card-body" aria-label="Event">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="When">{fmtDateTime(r.occurredAt)}</Fact>
          <Fact label="Who">
            {r.actorEmail ?? "—"}
            {r.actorRole && <span className="block text-sm text-muted">{ROLE_LABEL_GY[r.actorRole as Role] ?? plain(r.actorRole)}</span>}
          </Fact>
          <Fact label="Record">
            {resourceLabel(r.resourceType)}
            {r.resourceId && <span className="block break-all font-mono text-sm text-muted">{r.resourceId}</span>}
          </Fact>
          <Fact label="Data">
            <Badge tone={CLASSIFICATION_TONE[cls] ?? "neutral"}>{CLASSIFICATION_LABEL[cls] ?? plain(r.classification)}</Badge>
          </Fact>
          <Fact label="Severity">{plain(r.severity)}</Fact>
          <Fact label="IP address">{r.ipAddress ?? "—"}</Fact>
          {reason && (
            <div className="sm:col-span-2 lg:col-span-3">
              <Fact label="Reason">{reason}</Fact>
            </div>
          )}
        </dl>
      </section>

      {keys.length > 0 && (
        <section className="card overflow-hidden" aria-labelledby="change-h">
          <h2 id="change-h" className="border-b border-line px-5 py-4 text-lg font-semibold text-foreground sm:px-6">
            Before and after
          </h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Field</TableHead>
                <TableHead>Before</TableHead>
                <TableHead>After</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((k) => {
                const b = before?.[k];
                const a = after?.[k];
                return (
                  <TableRow key={k} className={show(b) !== show(a) ? "bg-warning-50/50" : undefined}>
                    <TableCell className="whitespace-nowrap font-medium text-foreground">{fieldLabel(k)}</TableCell>
                    <TableCell className="break-all">{show(b)}</TableCell>
                    <TableCell className="break-all">{show(a)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      )}

      {otherContext.length > 0 && (
        <section className="card card-body" aria-labelledby="context-h">
          <h2 id="context-h" className="mb-3 text-lg font-semibold text-foreground">
            Details
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {otherContext.map(([k, v]) => (
              <Fact key={k} label={fieldLabel(k)}>
                {show(v)}
              </Fact>
            ))}
          </dl>
        </section>
      )}

      <section className="card card-body" aria-labelledby="chain-h">
        <h2 id="chain-h" className="mb-3 text-lg font-semibold text-foreground">
          Hash chain
        </h2>
        <dl className="grid gap-4">
          <Fact label="This entry">
            <span className="break-all font-mono text-sm">{r.thisHash}</span>
          </Fact>
          <Fact label="Previous entry">
            <span className="break-all font-mono text-sm">{r.prevHash ?? "First entry"}</span>
          </Fact>
        </dl>
      </section>
    </div>
  );
}
