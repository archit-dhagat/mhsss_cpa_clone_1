// Server components for the admin configuration pages (fees, licensing
// rules, subsidy, Minimum Standards).
import { Badge } from "@/components/ui/badge";
import { fmtDate } from "@/lib/format";
import { fmtSettingValue, type SettingPage } from "@/lib/settings-defs";
import type { SettingState } from "@/lib/settings";
import { SettingEditor, type SettingRowData } from "./SettingEditor";

export function IllustrativeBadge() {
  return (
    <Badge tone="gold" size="sm">
      Illustrative
    </Badge>
  );
}

/** Rows for one card of a settings page, in definition order. */
export function settingRows(settings: Map<string, SettingState>, page: SettingPage, section: string): SettingRowData[] {
  return Array.from(settings.values())
    .filter((s) => s.def.page === page && s.def.section === section)
    .map((s) => ({
      id: s.def.id,
      section: s.def.section,
      label: s.def.label,
      value: s.value,
      valueText: fmtSettingValue(s.def, s.value),
      unit: s.def.unit,
      ratio: s.def.field === "ratio",
      min: s.def.min,
      max: s.def.max,
      illustrative: s.illustrative,
      confirmable: s.def.illustrativeByDefault,
      effect: s.def.effect,
      lastChange: s.lastChange ? { at: s.lastChange.at.toISOString(), by: s.lastChange.by } : null,
    }));
}

/** Any Illustrative value on the given page. */
export function hasIllustrative(settings: Map<string, SettingState>, page: SettingPage): boolean {
  return Array.from(settings.values()).some((s) => s.def.page === page && s.illustrative);
}

/** Label, value and Edit per row; a table on wide screens, a stack on phones. */
export function SettingRows({ rows }: { rows: SettingRowData[] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map((r) => (
        <div
          key={r.id}
          className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
          data-setting={r.id}
        >
          <dt className="min-w-0 sm:flex-1">
            <span className="block text-base text-foreground">{r.label}</span>
            {r.lastChange && (
              <span className="block text-sm text-muted">
                Changed {fmtDate(r.lastChange.at)}
                {r.lastChange.by ? ` · ${r.lastChange.by}` : ""}
              </span>
            )}
          </dt>
          <dd className="flex shrink-0 flex-wrap items-center gap-3 sm:justify-end">
            <span className="tabular text-lg font-semibold text-foreground">{r.valueText}</span>
            {r.illustrative && <IllustrativeBadge />}
            <SettingEditor s={r} />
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
    <p className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-base text-ink-700">
      <IllustrativeBadge /> Placeholder value, to confirm with the CPA.
    </p>
  );
}
