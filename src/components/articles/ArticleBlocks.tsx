import { Check, Info, TriangleAlert } from "lucide-react";
import type { ArticleBlock } from "@/content/articles";
import { cn } from "@/lib/cn";

/* One renderer per block kind. Reading text is text-lg; boxes use the site's card border and radius. */

const TEXT = "max-w-[68ch] text-lg leading-relaxed text-ink-700";
const BOX = "rounded-xl border border-line bg-surface shadow-xs";

function Compare({ columns, rows }: Extract<ArticleBlock, { kind: "compare" }>) {
  return (
    <>
      {/* md and up: one table, columns aligned row by row. */}
      <div className={cn(BOX, "hidden overflow-hidden md:block")}>
        <table className="w-full table-fixed text-left text-base">
          <thead className="bg-brand-50 text-foreground">
            <tr>
              <td className="w-[24%] px-5 py-3" />
              {columns.map((c) => (
                <th key={c} scope="col" className="px-5 py-3 text-lg font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-line align-top">
                <th scope="row" className="px-5 py-4 text-base font-semibold text-muted">
                  {r.label}
                </th>
                {r.values.map((v, i) => (
                  <td key={i} className="px-5 py-4 leading-relaxed text-foreground">
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Phones: one card per column. */}
      <div className="grid grid-cols-1 gap-4 md:hidden">
        {columns.map((c, col) => (
          <div key={c} className={cn(BOX, "overflow-hidden")}>
            <h3 className="bg-brand-50 px-5 py-3 text-lg font-semibold text-foreground">{c}</h3>
            <dl className="divide-y divide-line">
              {rows.map((r) => (
                <div key={r.label} className="px-5 py-3">
                  <dt className="text-sm font-semibold text-muted">{r.label}</dt>
                  <dd className="mt-0.5 text-base leading-relaxed text-foreground">{r.values[col]}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}

export function ArticleBlockView({ block }: { block: ArticleBlock }) {
  switch (block.kind) {
    case "p":
      return <p className={TEXT}>{block.text}</p>;
    case "list":
      return (
        <ul className="max-w-[68ch] space-y-2.5">
          {block.items.map((t) => (
            <li key={t} className="flex items-start gap-3 text-lg leading-relaxed text-ink-700">
              <span aria-hidden="true" className="mt-[0.75rem] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700" />
              <span className="min-w-0">{t}</span>
            </li>
          ))}
        </ul>
      );
    case "checklist":
      return (
        <ul className={cn(BOX, "divide-y divide-line px-5 sm:px-6")}>
          {block.items.map((t) => (
            <li key={t} className="flex items-start gap-3 py-3 text-base leading-snug text-ink-700 sm:text-lg">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <span className="min-w-0">{t}</span>
            </li>
          ))}
        </ul>
      );
    case "steps":
      return (
        <ol className="flex flex-col gap-4">
          {block.items.map((s, i) => (
            <li key={s.title} className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-semibold text-brand-700"
              >
                {i + 1}
              </span>
              <div className="min-w-0 max-w-[64ch] pt-0.5">
                <p className="text-lg font-semibold leading-snug text-foreground">{s.title}</p>
                <p className="mt-1 text-base leading-relaxed text-ink-700 sm:text-lg">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      );
    case "callout": {
      const warn = block.tone === "warning";
      const Icon = warn ? TriangleAlert : Info;
      return (
        <div
          className={cn(
            "flex items-start gap-3 rounded-xl border p-5",
            warn ? "border-warning-200 bg-warning-50" : "border-brand-200 bg-brand-50"
          )}
        >
          <Icon className={cn("mt-0.5 h-6 w-6 shrink-0", warn ? "text-warning-700" : "text-brand-700")} aria-hidden="true" />
          <div className="min-w-0 max-w-[64ch]">
            {block.title && <p className="text-lg font-semibold text-foreground">{block.title}</p>}
            <p className={cn("text-base leading-relaxed text-foreground sm:text-lg", block.title && "mt-1")}>{block.text}</p>
          </div>
        </div>
      );
    }
    case "compare":
      return <Compare {...block} />;
  }
}
