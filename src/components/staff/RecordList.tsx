import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

export interface RecordRow {
  id: string;
  href?: string;
  title: string;
  subtitle?: string;
  /** Cell values in the same order as `columns`. */
  cells: React.ReactNode[];
}

/** Read-only record list: a table from 768px, stacked cards below. Server-safe. */
export function RecordList({
  columns,
  rows,
  empty,
  titleHeader = "Centre",
}: {
  columns: string[];
  rows: RecordRow[];
  empty: string;
  titleHeader?: string;
}) {
  if (rows.length === 0) return <EmptyState title={empty} />;
  return (
    <>
      <div className="card hidden overflow-hidden md:block">
        <table className="table">
          <thead>
            <tr>
              <th>{titleHeader}</th>
              {columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
              <th>
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.href ? (
                    <Link href={r.href} className="font-semibold text-foreground hover:text-brand-700 hover:underline">
                      {r.title}
                    </Link>
                  ) : (
                    <span className="font-semibold text-foreground">{r.title}</span>
                  )}
                  {r.subtitle && <div className="text-sm text-muted">{r.subtitle}</div>}
                </td>
                {r.cells.map((c, i) => (
                  <td key={i}>{c}</td>
                ))}
                <td className="text-right">
                  {r.href && (
                    <Link
                      href={r.href}
                      className="inline-flex min-h-[3rem] items-center gap-1 font-medium text-brand-700 hover:underline"
                      aria-label={`Open ${r.title}`}
                    >
                      Open <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((r) => {
          const body = (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-foreground">{r.title}</p>
                {r.subtitle && <p className="text-sm text-muted">{r.subtitle}</p>}
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
                  {r.cells.map((c, i) => (
                    <div key={i} className="min-w-0">
                      <dt className="text-sm text-muted">{columns[i]}</dt>
                      <dd className="text-[0.9375rem] text-foreground">{c}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              {r.href && <ChevronRight className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />}
            </>
          );
          return (
            <li key={r.id}>
              {r.href ? (
                <Link href={r.href} className="card flex items-center gap-3 px-4 py-4">
                  {body}
                </Link>
              ) : (
                <div className="card flex items-center gap-3 px-4 py-4">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
