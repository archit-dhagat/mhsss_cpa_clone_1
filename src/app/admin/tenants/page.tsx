import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { Building, Plus } from "lucide-react";
import { fmtDate } from "@/lib/format";

const PROSPECTIVE_STATES = [
  { code: "FL", name: "Florida", agency: "Florida Department of Children & Families", stage: "Discovery" },
  { code: "TN", name: "Tennessee", agency: "TN Dept of Human Services — Child Care", stage: "RFP response" },
  { code: "AL", name: "Alabama", agency: "Alabama DHR", stage: "Pre-discovery" },
  { code: "SC", name: "South Carolina", agency: "SC Dept of Social Services", stage: "Discovery" },
];

export default async function TenantsPage() {
  const tenants = await prisma.tenant.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { configEntries: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">Tenants</h1>
          <p className="text-slate-600 mt-1">
            States operating on the platform · plus prospective states in discovery.
          </p>
        </div>
        <button className="btn-outline" disabled>
          <Plus className="h-4 w-4" /> Add tenant
        </button>
      </div>

      <section>
        <h2 className="text-lg font-bold mb-3">Live tenants</h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>State</th>
                <th>Agency</th>
                <th>Config entries</th>
                <th>Onboarded</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td className="font-mono">{t.code}</td>
                  <td className="font-medium text-navy-900 inline-flex items-center gap-2">
                    <Building className="h-4 w-4 text-slate-400" /> {t.name}
                  </td>
                  <td>{t.agencyName}</td>
                  <td className="font-mono">{t._count.configEntries}</td>
                  <td className="text-slate-500">{fmtDate(t.createdAt)}</td>
                  <td>
                    <GenericBadge tone="success">Live</GenericBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3">Pipeline (prospective)</h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>State</th>
                <th>Agency</th>
                <th>Stage</th>
              </tr>
            </thead>
            <tbody>
              {PROSPECTIVE_STATES.map((s) => (
                <tr key={s.code}>
                  <td className="font-mono">{s.code}</td>
                  <td className="font-medium text-slate-700 inline-flex items-center gap-2">
                    <Building className="h-4 w-4 text-slate-400" /> {s.name}
                  </td>
                  <td>{s.agency}</td>
                  <td>
                    <GenericBadge tone={s.stage === "RFP response" ? "warn" : "info"}>{s.stage}</GenericBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
