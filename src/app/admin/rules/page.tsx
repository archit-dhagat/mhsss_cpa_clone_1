import { INDICATOR_LIBRARY } from "@/lib/reference";
import { GenericBadge } from "@/components/StatusBadge";

export default function RulesPage() {
  // Group by chapter
  const byChapter = INDICATOR_LIBRARY.reduce<Record<string, typeof INDICATOR_LIBRARY>>((acc, r) => {
    (acc[r.chapter] ||= []).push(r);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Indicator library</h1>
        <p className="text-slate-600 mt-1">
          {INDICATOR_LIBRARY.length} rules in the current state library, used during inspections and enforcement.
        </p>
      </div>

      <div className="rounded-md bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700">
        <strong>Versioned per LicensingYear.</strong> Each rule carries a severity class (A–D), correctable flag,
        evidence requirement, and citation history pointer. The agency adopts the national minimum standards and may add
        agency-specific extensions.
      </div>

      {Object.entries(byChapter).map(([chapter, rules]) => (
        <section key={chapter}>
          <h2 className="text-lg font-bold mb-2 text-navy-900">{chapter}</h2>
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Description</th>
                  <th>Severity</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.code}>
                    <td className="font-mono text-xs">{r.code}</td>
                    <td>{r.description}</td>
                    <td>
                      <GenericBadge tone={r.severity === "D" ? "danger" : r.severity === "C" ? "warn" : "info"}>
                        Class {r.severity}
                      </GenericBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
