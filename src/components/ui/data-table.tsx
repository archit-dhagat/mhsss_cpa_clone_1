"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { EmptyState } from "./empty-state";

export interface DataTableColumn<T> {
  /** Property of the row used for sorting and filtering. */
  key: keyof T & string;
  header: string;
  sortable?: boolean;
  align?: "left" | "right";
  /** Custom cell. Only usable from client components (functions do not cross the server boundary). */
  cell?: (row: T) => React.ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  /** Stable key for each row. Defaults to `id` when present, else the index. */
  rowKey?: (row: T, index: number) => string;
  /** Show the filter box. */
  filterable?: boolean;
  filterPlaceholder?: string;
  caption?: string;
  initialSort?: { key: keyof T & string; dir: "asc" | "desc" };
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: React.ReactNode;
  className?: string;
}

type SortState<T> = { key: keyof T & string; dir: "asc" | "desc" } | null;

function compare(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  filterable = true,
  filterPlaceholder = "Filter",
  caption,
  initialSort,
  emptyTitle = "Nothing matches",
  emptyDescription = "Try a different search term.",
  toolbar,
  className,
}: DataTableProps<T>) {
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<SortState<T>>(initialSort ?? null);
  const filterId = React.useId();

  const visible = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows;
    if (q) {
      out = out.filter((row) =>
        columns.some((c) => {
          const value = row[c.key];
          return value != null && String(value).toLowerCase().includes(q);
        })
      );
    }
    if (sort) {
      const factor = sort.dir === "asc" ? 1 : -1;
      out = [...out].sort((a, b) => factor * compare(a[sort.key], b[sort.key]));
    }
    return out;
  }, [rows, columns, query, sort]);

  function toggleSort(key: keyof T & string) {
    setSort((current) => {
      if (!current || current.key !== key) return { key, dir: "asc" };
      if (current.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  }

  return (
    <div className={cn("card overflow-hidden", className)}>
      {(filterable || toolbar) && (
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          {filterable && (
            <div className="relative min-w-0 flex-1 sm:max-w-xs">
              <label htmlFor={filterId} className="sr-only">
                {filterPlaceholder}
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id={filterId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={filterPlaceholder}
                className="input pl-9"
              />
            </div>
          )}
          <div className="ml-auto flex items-center gap-3">
            <span className="tabular text-xs text-muted" aria-live="polite">
              {visible.length} of {rows.length}
            </span>
            {toolbar}
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} className="rounded-none border-0" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table">
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead>
              <tr>
                {columns.map((c) => {
                  const active = sort?.key === c.key;
                  const ariaSort = active ? (sort!.dir === "asc" ? "ascending" : "descending") : "none";
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={c.sortable ? ariaSort : undefined}
                      className={cn(c.align === "right" && "!text-right", c.className)}
                    >
                      {c.sortable ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(c.key)}
                          className={cn(
                            "-mx-1.5 inline-flex items-center gap-1 rounded px-1.5 py-1 font-semibold uppercase tracking-[0.06em] transition-colors hover:text-foreground",
                            active && "text-foreground"
                          )}
                        >
                          {c.header}
                          {active ? (
                            sort!.dir === "asc" ? (
                              <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ArrowDown className="h-3 w-3" aria-hidden="true" />
                            )
                          ) : (
                            <ChevronsUpDown className="h-3 w-3 opacity-50" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        c.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((row, i) => (
                <tr key={rowKey ? rowKey(row, i) : typeof row.id === "string" ? row.id : i}>
                  {columns.map((c) => (
                    <td key={c.key} className={cn(c.align === "right" && "tabular text-right", c.className)}>
                      {c.cell ? c.cell(row) : ((row[c.key] ?? "—") as React.ReactNode)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
