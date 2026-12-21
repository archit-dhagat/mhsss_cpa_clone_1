import Link from "next/link";
import { Prisma } from "@prisma/client";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { countLicensedCentres, countOpenApplications } from "@/lib/centre-counts";
import { verifyAuditChain } from "@/lib/compliance/audit";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { findSettingDef, fmtSettingValue } from "@/lib/settings-defs";
import { STAFF_ROLES } from "@/lib/staff-users";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/ui/stat-tile";
import { STATE_TONE, getIntegrations } from "./_lib/integrations";
import { INCIDENT_CATEGORY, actionLabel, resourceLabel } from "./compliance/_lib/audit-labels";
import { openEntries } from "./training/_lib/unmatched";

export const dynamic = "force-dynamic";

type Tone = "danger" | "warn" | "info" | "neutral";

interface AttentionItem {
  key: string;
  title: string;
  detail: string;
  href: string;
  badge: string;
  tone: Tone;
}

const INCIDENT_STATUS: Record<string, string> = { DETECTED: "Open", CONTAINED: "Contained", RECOVERED: "Recovered" };
const USER_OP: Record<string, string> = {
  update: "Account updated",
  disable: "Account disabled",
  enable: "Account enabled",
  "cancel-invite": "Invite cancelled",
  "resend-invite": "Invite resent",
};

const DOT: Record<Tone, string> = {
  danger: "bg-danger-500",
  warn: "bg-warning-500",
  info: "bg-info-500",
  neutral: "bg-ink-300",
};

function parse(text: string | null): Record<string, unknown> | null {
  if (!text) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** One line for an administrator's change in the audit log. */
function describeChange(r: {
  resourceType: string;
  resourceId: string | null;
  action: string;
  beforeJson: string | null;
  afterJson: string | null;
  contextJson: string | null;
}): { title: string; detail: string | null } {
  const ctx = parse(r.contextJson);
  if (r.resourceType === "Setting" && r.resourceId) {
    const def = findSettingDef(r.resourceId);
    const before = Number(parse(r.beforeJson)?.value);
    const after = Number(parse(r.afterJson)?.value);
    const title = typeof ctx?.setting === "string" ? ctx.setting : def ? def.label : "Setting";
    const detail =
      def && Number.isFinite(before) && Number.isFinite(after) && before !== after
        ? `${fmtSettingValue(def, before)} → ${fmtSettingValue(def, after)}`
        : null;
    return { title, detail };
  }
  if (r.resourceType === "User" && typeof ctx?.op === "string" && USER_OP[ctx.op]) return { title: USER_OP[ctx.op], detail: null };
  return { title: `${resourceLabel(r.resourceType)}: ${actionLabel(r.action).toLowerCase()}`, detail: null };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function AdminOverview() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [centres, open, staff, invites, failedSignIns, overdue, incidents, awaiting, trainingRuns, changes, chain, settings, integrations] =
    await Promise.all([
      countLicensedCentres(),
      countOpenApplications(),
      prisma.user.count({ where: { role: { in: [...STAFF_ROLES] }, status: "ACTIVE" } }),
      prisma.user.count({ where: { role: { in: [...STAFF_ROLES] }, status: "INVITED" } }),
      prisma.auditLog.count({ where: { action: "LOGIN_FAILED", occurredAt: { gte: weekAgo } } }),
      prisma.poam.findMany({
        where: { status: "DELAYED" },
        orderBy: { targetCloseAt: "asc" },
        select: { id: true, title: true, poamNumber: true, targetCloseAt: true },
      }),
      prisma.securityIncident.findMany({
        where: { status: { notIn: ["CLOSED"] } },
        orderBy: { detectedAt: "desc" },
        select: { id: true, caseNumber: true, category: true, status: true },
      }),
      prisma.changeRequest.findMany({
        where: { status: "REVIEW" },
        orderBy: { createdAt: "desc" },
        select: { id: true, ticketNumber: true, title: true },
      }),
      prisma.trainingSyncRun.findMany({
        where: { unmatched: { not: Prisma.DbNull } },
        orderBy: { startedAt: "desc" },
        take: 50,
        select: { id: true, unmatched: true },
      }),
      prisma.auditLog.findMany({
        where: { actorRole: "ADMIN", action: { in: ["WRITE", "DELETE", "EXPORT"] } },
        orderBy: { occurredAt: "desc" },
        take: 6,
        select: {
          id: true,
          occurredAt: true,
          actorEmail: true,
          action: true,
          resourceType: true,
          resourceId: true,
          beforeJson: true,
          afterJson: true,
          contextJson: true,
        },
      }),
      verifyAuditChain(),
      getSettings(),
      getIntegrations(),
    ]);

  const unmatched = openEntries(trainingRuns).length;
  const illustrative = Array.from(settings.values()).filter((s) => s.illustrative).length;

  const attention: AttentionItem[] = [
    ...overdue.map((p) => ({
      key: `poam-${p.id}`,
      title: p.title,
      detail: p.targetCloseAt ? `${p.poamNumber} · due ${fmtDate(p.targetCloseAt)}` : p.poamNumber,
      href: "/admin/compliance/actions",
      badge: "Overdue",
      tone: "danger" as const,
    })),
    ...incidents.map((i) => ({
      key: `inc-${i.id}`,
      title: INCIDENT_CATEGORY[i.category] ?? i.category,
      detail: i.caseNumber,
      href: "/admin/compliance/incidents",
      badge: INCIDENT_STATUS[i.status] ?? "Open",
      tone: (i.status === "DETECTED" ? "danger" : "warn") as Tone,
    })),
    ...awaiting.map((c) => ({
      key: `chg-${c.id}`,
      title: c.title,
      detail: c.ticketNumber,
      href: "/admin/compliance/changes",
      badge: "Awaiting approval",
      tone: "warn" as const,
    })),
    ...(failedSignIns > 0
      ? [{ key: "signin", title: plural(failedSignIns, "failed sign-in"), detail: "Last 7 days", href: "/admin/compliance/audit?action=LOGIN_FAILED", badge: "Review", tone: "warn" as const }]
      : []),
    ...(invites > 0
      ? [{ key: "invites", title: `${plural(invites, "invite")} not yet accepted`, detail: "Staff accounts", href: "/admin/users?status=INVITED", badge: "Pending", tone: "info" as const }]
      : []),
    ...(unmatched > 0
      ? [{ key: "training", title: `${plural(unmatched, "training row")} not matched`, detail: "Coursera", href: "/admin/training", badge: "Review", tone: "info" as const }]
      : []),
    ...(illustrative > 0
      ? [{ key: "illustrative", title: `${plural(illustrative, "value")} marked Illustrative`, detail: "Licence fees and licensing rules", href: "/admin/fees", badge: "To confirm", tone: "neutral" as const }]
      : []),
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Administration</h1>

      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Licensed centres" value={centres} tone="success" />
        <StatTile label="Open applications" value={open} tone="info" />
        <StatTile label="Active staff accounts" value={staff} tone="brand" href="/admin/users?status=ACTIVE" />
        <StatTile label="Audit chain" value={chain.ok ? "Verified" : "Broken"} tone={chain.ok ? "success" : "danger"} href="/admin/compliance/audit" />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card overflow-hidden" aria-labelledby="attention-h">
          <div className="flex min-h-[3.75rem] items-center justify-between border-b border-line px-5 py-3 sm:px-6">
            <h2 id="attention-h" className="text-lg font-semibold text-foreground">
              Needs attention
            </h2>
            <span className="tabular text-base font-semibold text-muted">{attention.length}</span>
          </div>
          {attention.length === 0 ? (
            <p className="px-5 py-6 text-base text-muted sm:px-6">Nothing needs attention.</p>
          ) : (
            <ul className="divide-y divide-line">
              {attention.map((a) => (
                <li key={a.key}>
                  <Link href={a.href} className="flex min-h-[3.75rem] items-center gap-3 px-5 py-3 transition-colors hover:bg-ink-50 sm:px-6">
                    <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${DOT[a.tone]}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-medium text-foreground">{a.title}</span>
                      <span className="block truncate text-sm text-muted">{a.detail}</span>
                    </span>
                    <Badge tone={a.tone}>{a.badge}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden" aria-labelledby="changes-h">
          <div className="flex min-h-[3.75rem] items-center justify-between border-b border-line px-5 py-3 sm:px-6">
            <h2 id="changes-h" className="text-lg font-semibold text-foreground">
              Recent changes
            </h2>
            <Link
              href="/admin/compliance/audit?role=ADMIN"
              className="inline-flex min-h-[2.75rem] items-center gap-1 text-base font-medium text-brand-700 hover:underline"
            >
              Audit log <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {changes.length === 0 ? (
            <p className="px-5 py-6 text-base text-muted sm:px-6">No changes yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {changes.map((c) => {
                const d = describeChange(c);
                return (
                  <li key={c.id} className="flex min-h-[3.75rem] items-center gap-3 px-5 py-3 sm:px-6">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-medium text-foreground">{d.title}</span>
                      <span className="block truncate text-sm text-muted">
                        {[d.detail, c.actorEmail, fmtDateTime(c.occurredAt)].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <Badge tone="neutral">{resourceLabel(c.resourceType)}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="card overflow-hidden" aria-labelledby="connections-h">
        <div className="flex min-h-[3.75rem] items-center justify-between border-b border-line px-5 py-3 sm:px-6">
          <h2 id="connections-h" className="text-lg font-semibold text-foreground">
            Connections
          </h2>
          <Link
            href="/admin/integrations"
            className="inline-flex min-h-[2.75rem] items-center gap-1 text-base font-medium text-brand-700 hover:underline"
          >
            All connections <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
          {integrations.map((i) => (
            <li key={i.name} className="flex min-h-[4.5rem] flex-col justify-center gap-1.5 bg-surface px-5 py-3 sm:px-6">
              <span className="text-base font-medium text-foreground">{i.name}</span>
              <span>
                <Badge tone={STATE_TONE[i.state]} dot>
                  {i.stateLabel}
                </Badge>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
