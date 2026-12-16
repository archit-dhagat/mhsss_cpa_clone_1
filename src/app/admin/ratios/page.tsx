import { prisma } from "@/lib/db";

export default async function RatiosPage() {
  const tenant = await prisma.tenant.findFirst();
  const ratios = await prisma.stateConfig.findMany({
    where: { tenantId: tenant!.id, domain: "RATIO" },
    orderBy: { key: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Staff : child ratio table</h1>
        <p className="text-slate-600 mt-1">
          Maximum children per staff member and group-size cap by age group.
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="font-bold">Current ratios</h3>
          <div className="text-xs text-slate-500 mt-0.5">
            National regulations set the minimum; the agency may be stricter.
          </div>
        </div>
        <div className="card-body">
          <table className="table">
            <thead>
              <tr>
                <th>Age group</th>
                <th>Ratio</th>
                <th>Max group size</th>
                <th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {ratios.map((r) => {
                const v = JSON.parse(r.value);
                return (
                  <tr key={r.id}>
                    <td className="font-medium">{prettyKey(r.key)}</td>
                    <td className="font-mono text-sm">{v.ratio}</td>
                    <td className="font-mono text-sm">{v.maxGroup}</td>
                    <td className="text-slate-500">{r.updatedAt.toLocaleDateString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function prettyKey(k: string): string {
  return ({
    INFANT: "Infants (< 12 months)",
    ONE_YEAR: "1-year-olds",
    TWO_YEAR: "2-year-olds",
    THREE_YEAR: "3-year-olds",
    FOUR_YEAR: "4-year-olds",
    FIVE_YEAR: "5-year-olds",
  } as Record<string, string>)[k] ?? k;
}
