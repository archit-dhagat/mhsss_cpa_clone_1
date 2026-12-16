import { prisma } from "@/lib/db";
import { fmtMoney } from "@/lib/format";

export default async function FeesPage() {
  const tenant = await prisma.tenant.findFirst();
  const fees = await prisma.stateConfig.findMany({
    where: { tenantId: tenant!.id, domain: "FEE" },
    orderBy: { key: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Fee schedule</h1>
        <p className="text-slate-600 mt-1">Annual license fees by license type and capacity tier.</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="font-bold">Current schedule</h3>
          <div className="text-xs text-slate-500 mt-0.5">Effective immediately upon save · audited</div>
        </div>
        <div className="card-body">
          <table className="table">
            <thead>
              <tr>
                <th>Key</th>
                <th>Label</th>
                <th>Amount</th>
                <th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {fees.map((f) => (
                <tr key={f.id}>
                  <td className="font-mono text-xs">{f.key}</td>
                  <td>{labelFor(f.key)}</td>
                  <td className="font-bold">{fmtMoney(Number(f.value))}</td>
                  <td className="text-slate-500">{f.updatedAt.toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-md bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700">
        <strong>Note:</strong> this is a write-enabled editor with audit log — a state director
        can adjust fees same-day without an engineering ticket.
      </div>
    </div>
  );
}

function labelFor(key: string): string {
  switch (key) {
    case "CCLC_FEE_TIER_1_25": return "CCLC · 1–25 children";
    case "CCLC_FEE_TIER_26_50": return "CCLC · 26–50 children";
    case "CCLC_FEE_TIER_51_100": return "CCLC · 51–100 children";
    case "CCLC_FEE_TIER_101_200": return "CCLC · 101–200 children";
    case "CCLC_FEE_TIER_200PLUS": return "CCLC · 201+ children";
    case "FCCLH_FLAT": return "FCCLH · flat (any capacity ≤ 6)";
    default: return key;
  }
}
