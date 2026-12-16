import Link from "next/link";
import {
  ShieldCheck,
  FileText,
  Database,
  AlertTriangle,
  ListTree,
  Users,
  Key,
  Briefcase,
  ScrollText,
  ChevronRight,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import {
  FRAMEWORK_LABEL,
  STATUS_TONE,
  type ImplementationStatus,
} from "@/lib/compliance/controls";

export const dynamic = "force-dynamic";

const FRAMEWORK_BLURB: Record<string, string> = {
  NIST_800_53: "Federal baseline (Rev 5) — required for all FISMA Moderate systems.",
  FEDRAMP_MODERATE: "FedRAMP authorization to operate inside US Federal cloud.",
  SOC2: "Trust Services Criteria attestation; required by most state CIO offices.",
  SOX_404: "ICFR over licensure-fee revenue stream.",
  PCI_DSS: "Card data scope — engaged only via tokenization vault.",
  HIPAA: "Applies when child screening data flows from a covered entity.",
  STATE_PRIVACY: "GA PIPA breach notification + DSAR rights.",
};

export default async function ComplianceHome() {
  // Roll up control counts per framework
  const controls = await prisma.complianceControl.findMany();
  const rollup = new Map<
    string,
    Partial<Record<ImplementationStatus, number>> & { total: number }
  >();
  for (const c of controls) {
    const row = rollup.get(c.framework) ?? { total: 0 };
    row.total = (row.total ?? 0) + 1;
    const s = c.implementationStatus as ImplementationStatus;
    row[s] = (row[s] ?? 0) + 1;
    rollup.set(c.framework, row);
  }

  const auditCount = await prisma.auditLog.count();
  const poamOpen = await prisma.poam.count({ where: { status: { in: ["OPEN", "IN_PROGRESS", "DELAYED"] } } });
  const incidentsOpen = await prisma.securityIncident.count({
    where: { status: { notIn: ["CLOSED"] } },
  });
  const dataMapRows = await prisma.dataClassification.count();
  const vendors = await prisma.vendorAssessment.count();
  const keys = await prisma.encryptionKey.count();
  const changeOpen = await prisma.changeRequest.count({
    where: { status: { in: ["DRAFT", "REVIEW", "APPROVED"] } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <ShieldCheck className="h-7 w-7 text-accent-500" /> Compliance &amp; Security
        </h1>
        <p className="text-slate-600 mt-1">
          Placeholders and control hooks across FedRAMP / NIST 800-53 / SOC 2 / SOX 404 / PCI DSS /
          HIPAA / state privacy.  Every framework rolls up live from the catalog in{" "}
          <code className="bg-slate-100 px-1 rounded">lib/compliance/controls.ts</code>.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi href="/admin/compliance/audit" label="Audit events" value={auditCount} icon={<ScrollText className="h-4 w-4" />} />
        <Kpi href="/admin/compliance/poam" label="Open POA&M items" value={poamOpen} icon={<ListTree className="h-4 w-4" />} tone={poamOpen > 0 ? "warn" : "neutral"} />
        <Kpi href="/admin/compliance/incidents" label="Open incidents" value={incidentsOpen} icon={<AlertTriangle className="h-4 w-4" />} tone={incidentsOpen > 0 ? "danger" : "neutral"} />
        <Kpi href="/admin/compliance/data-map" label="Classified fields" value={dataMapRows} icon={<Database className="h-4 w-4" />} />
        <Kpi href="/admin/compliance/vendors" label="Vendors / sub-processors" value={vendors} icon={<Briefcase className="h-4 w-4" />} />
        <Kpi href="/admin/compliance/keys" label="Encryption keys" value={keys} icon={<Key className="h-4 w-4" />} />
        <Kpi href="/admin/compliance/changes" label="Open change requests" value={changeOpen} icon={<FileText className="h-4 w-4" />} />
        <Kpi href="/admin/compliance/access-reviews" label="Access reviews" value={0} icon={<Users className="h-4 w-4" />} />
      </div>

      {/* Framework coverage */}
      <section>
        <h2 className="text-lg font-bold mb-3">Framework coverage</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Object.entries(FRAMEWORK_LABEL).map(([code, label]) => {
            const row = rollup.get(code) ?? { total: 0 };
            const implemented = row.IMPLEMENTED ?? 0;
            const inherited = row.INHERITED ?? 0;
            const placeholder = row.PLACEHOLDER ?? 0;
            const planned = row.PLANNED ?? 0;
            const total = row.total ?? 0;
            const covered = implemented + inherited;
            const pct = total === 0 ? 0 : Math.round((covered / total) * 100);
            return (
              <Link
                key={code}
                href={`/admin/compliance/framework/${code}`}
                className="card card-body hover:shadow-md transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                      {code.replace(/_/g, " ")}
                    </div>
                    <h3 className="text-lg font-bold text-navy-900">{label}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{FRAMEWORK_BLURB[code]}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-navy-900">
                      {pct}<span className="text-base text-slate-400 font-bold">%</span>
                    </div>
                    <div className="text-xs text-slate-500">{covered}/{total} covered</div>
                  </div>
                </div>
                <div className="mt-3 h-2 bg-slate-100 rounded overflow-hidden flex">
                  <div className="bg-emerald-500" style={{ width: `${(implemented / Math.max(total, 1)) * 100}%` }} />
                  <div className="bg-sky-500" style={{ width: `${(inherited / Math.max(total, 1)) * 100}%` }} />
                  <div className="bg-amber-400" style={{ width: `${(placeholder / Math.max(total, 1)) * 100}%` }} />
                  <div className="bg-slate-300" style={{ width: `${(planned / Math.max(total, 1)) * 100}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1 text-xs">
                  {implemented > 0 && <GenericBadge tone="success">IMPLEMENTED · {implemented}</GenericBadge>}
                  {inherited > 0 && <GenericBadge tone="info">INHERITED · {inherited}</GenericBadge>}
                  {placeholder > 0 && <GenericBadge tone="warn">PLACEHOLDER · {placeholder}</GenericBadge>}
                  {planned > 0 && <GenericBadge tone="neutral">PLANNED · {planned}</GenericBadge>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Kpi({
  href,
  label,
  value,
  icon,
  tone = "neutral",
}: {
  href: string;
  label: string;
  value: number;
  icon: React.ReactNode;
  tone?: "neutral" | "warn" | "danger";
}) {
  const ring =
    tone === "warn" ? "ring-amber-200" : tone === "danger" ? "ring-red-200" : "ring-slate-200";
  return (
    <Link href={href} className={`rounded-lg ring-1 bg-white p-3 hover:shadow-sm transition ${ring}`}>
      <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold inline-flex items-center gap-1">
        {icon} {label}
      </div>
      <div className="flex items-center justify-between mt-1">
        <div className="text-2xl font-bold text-navy-900">{value}</div>
        <ChevronRight className="h-4 w-4 text-slate-400" />
      </div>
    </Link>
  );
}
