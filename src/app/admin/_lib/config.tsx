// Server-only: reads the GY StateConfig rows for the admin pages.
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { fmtDate } from "@/lib/format";

export interface ConfigRow {
  domain: string;
  key: string;
  value: unknown;
  updatedAt: Date | null;
}

export async function loadConfig(domains: string[]): Promise<Map<string, ConfigRow>> {
  const rows = await prisma.stateConfig.findMany({ where: { domain: { in: domains } } });
  const map = new Map<string, ConfigRow>();
  for (const r of rows) {
    let value: unknown = r.value;
    try {
      value = JSON.parse(r.value);
    } catch {
      /* plain string */
    }
    map.set(`${r.domain}.${r.key}`, { domain: r.domain, key: r.key, value, updatedAt: r.updatedAt });
  }
  return map;
}

export function IllustrativeBadge() {
  return (
    <Badge tone="gold" size="sm">
      Illustrative
    </Badge>
  );
}

export interface DisplayRow {
  label: string;
  value: string;
  illustrative?: boolean;
  updatedAt?: Date | null;
}

/** Label / value list that reads as a table on wide screens and a stack on phones. */
export function ConfigList({ rows }: { rows: DisplayRow[] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map((r) => (
        <div key={r.label} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
          <dt className="text-base text-foreground">{r.label}</dt>
          <dd className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span className="tabular text-lg font-semibold text-foreground">{r.value}</span>
            {r.illustrative && <IllustrativeBadge />}
            {r.updatedAt && <span className="text-sm text-muted">· {fmtDate(r.updatedAt)}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ConfigSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card overflow-hidden" aria-label={title}>
      <div className="border-b border-line px-5 py-4 sm:px-6">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {description && <p className="mt-0.5 text-base text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** Shown on any page that lists placeholder values. */
export function IllustrativeNote() {
  return (
    <p className="flex flex-wrap items-center gap-2 rounded-lg border border-gold-200 bg-gold-50 px-4 py-3 text-base text-gold-800">
      <IllustrativeBadge /> Placeholder value, to confirm with the CPA.
    </p>
  );
}
