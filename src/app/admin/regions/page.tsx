import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function RegionsPage() {
  const regions = await prisma.region.findMany({
    orderBy: { number: "asc" },
    include: {
      staffCoverage: { where: { status: "ACTIVE" }, select: { id: true, name: true, role: true }, orderBy: { name: "asc" } },
      _count: { select: { facilities: { where: { status: "ACTIVE" } }, applications: true } },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Regions</h1>
      <ul className="grid gap-4 md:grid-cols-2">
        {regions.map((r) => {
          const officers = r.staffCoverage.filter((s) => s.role === "REGULATOR");
          const inspectors = r.staffCoverage.filter((s) => s.role === "INSPECTOR");
          const uncovered = officers.length === 0 || inspectors.length === 0;
          return (
            <li key={r.id} className="card overflow-hidden" aria-label={`Region ${r.number}`}>
              <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-foreground">
                    Region {r.number} · {r.name}
                  </h2>
                  {r.capital && <p className="text-[0.9375rem] text-muted">{r.capital}</p>}
                </div>
                {uncovered && (
                  <Badge tone="warn" dot>
                    Gap
                  </Badge>
                )}
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-5 py-4">
                <People label="Licensing officers" people={officers.map((o) => o.name)} />
                <People label="Inspectors" people={inspectors.map((o) => o.name)} />
                <div>
                  <dt className="text-sm text-muted">Licensed centres</dt>
                  <dd className="tabular mt-0.5 text-lg font-semibold">{r._count.facilities}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Applications</dt>
                  <dd className="tabular mt-0.5 text-lg font-semibold">{r._count.applications}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function People({ label, people }: { label: string; people: string[] }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-base text-foreground">
        {people.length ? people.join(", ") : <span className="text-danger-700">None</span>}
      </dd>
    </div>
  );
}
