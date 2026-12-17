"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { fmtDate } from "@/lib/format";

export interface QueueRow {
  id: string;
  centre: string;
  provider: string;
  type: string;
  regionId: string;
  regionNumber: number;
  status: string;
  updatedAt: string;
  /** Licence warning, e.g. "Expires in 12 days" (provisional) or "Expired 3 days ago". */
  licenceNote?: { text: string; expired: boolean } | null;
}

export const STATUS_GROUPS: { id: string; label: string; statuses: string[] }[] = [
  { id: "new", label: "New", statuses: ["SUBMITTED"] },
  { id: "review", label: "In review", statuses: ["UNDER_REVIEW", "DOCS_REQUESTED"] },
  { id: "checks", label: "Checks", statuses: ["EXTERNAL_CHECKS"] },
  { id: "assessment", label: "Assessment", statuses: ["REGISTERED", "ASSESSMENT_SCHEDULED", "ASSESSMENT_COMPLETE", "COMPLIANCE_NOTICE"] },
  { id: "provisional", label: "Provisional", statuses: ["PROVISIONAL"] },
  { id: "licensed", label: "Licensed", statuses: ["LICENSED"] },
  { id: "closed", label: "Closed", statuses: ["REFUSED", "REVOKED", "WITHDRAWN"] },
];

/** Officer work queue: status and region chips, search, a table on wide screens and cards on phones. */
export function WorkQueue({
  rows,
  initialGroup = "all",
  hrefBase = "/regulator/applications",
  showClosedInAll = true,
}: {
  rows: QueueRow[];
  initialGroup?: string;
  hrefBase?: string;
  /** When false, the first chip reads "Open" and hides closed cases (dashboard work queue). */
  showClosedInAll?: boolean;
}) {
  const [group, setGroup] = React.useState(initialGroup);
  const [region, setRegion] = React.useState("all");
  const [q, setQ] = React.useState("");
  const searchId = React.useId();

  const regions = React.useMemo(
    () =>
      Array.from(new Map(rows.map((r) => [r.regionId, r.regionNumber])).entries()).sort((a, b) => a[1] - b[1]),
    [rows]
  );

  const closed = STATUS_GROUPS.find((g) => g.id === "closed")!.statuses;
  const inGroup = React.useCallback(
    (r: QueueRow, g: string) => {
      if (g === "all") return showClosedInAll || !closed.includes(r.status);
      return STATUS_GROUPS.find((x) => x.id === g)?.statuses.includes(r.status) ?? false;
    },
    [closed, showClosedInAll]
  );

  const regionRows = rows.filter((r) => region === "all" || r.regionId === region);
  const visible = regionRows.filter((r) => {
    if (!inGroup(r, group)) return false;
    const t = q.trim().toLowerCase();
    if (!t) return true;
    return r.centre.toLowerCase().includes(t) || r.provider.toLowerCase().includes(t) || r.type.toLowerCase().includes(t);
  });

  const groups = [{ id: "all", label: showClosedInAll ? "All" : "Open" }, ...STATUS_GROUPS].map((g) => ({
    ...g,
    count: regionRows.filter((r) => inGroup(r, g.id)).length,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <label htmlFor={searchId} className="sr-only">
            Search centres or providers
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            className="input pl-11"
            placeholder="Search centre or provider"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {regions.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Region">
            <Chip active={region === "all"} onClick={() => setRegion("all")}>
              All regions
            </Chip>
            {regions.map(([id, n]) => (
              <Chip key={id} active={region === id} onClick={() => setRegion(id)}>
                Region {n}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
        {groups.map((g) => (
          <Chip key={g.id} active={group === g.id} onClick={() => setGroup(g.id)} testId={`chip-${g.id}`}>
            {g.label}
            <span className={cn("tabular rounded-full px-1.5 text-sm", group === g.id ? "bg-paper/15" : "bg-ink-100 text-muted")}>
              {g.count}
            </span>
          </Chip>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No applications" />
      ) : (
        <>
          {/* Wide screens: table */}
          <div className="card hidden overflow-hidden md:block">
            <table className="table">
              <thead>
                <tr>
                  <th>Centre</th>
                  <th>Region</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link href={`${hrefBase}/${r.id}`} className="font-semibold text-foreground hover:text-brand-700 hover:underline">
                        {r.centre}
                      </Link>
                      <div className="text-sm text-muted">
                        {r.type} · {r.provider}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">Region {r.regionNumber}</td>
                    <td>
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={r.status} />
                        {r.licenceNote && <LicenceNote note={r.licenceNote} />}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-muted">{fmtDate(r.updatedAt)}</td>
                    <td className="text-right">
                      <Link
                        href={`${hrefBase}/${r.id}`}
                        className="inline-flex min-h-[3rem] items-center gap-1 font-medium text-brand-700 hover:underline"
                        aria-label={`Open ${r.centre}`}
                      >
                        Open <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones: cards */}
          <ul className="space-y-3 md:hidden">
            {visible.map((r) => (
              <li key={r.id}>
                <Link href={`${hrefBase}/${r.id}`} className="card flex items-center gap-3 px-4 py-4 active:bg-ink-50">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-base font-semibold text-foreground">{r.centre}</p>
                    <p className="text-sm text-muted">
                      Region {r.regionNumber} · {r.type}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={r.status} />
                      {r.licenceNote && <LicenceNote note={r.licenceNote} />}
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function LicenceNote({ note }: { note: { text: string; expired: boolean } }) {
  return (
    <Badge tone={note.expired ? "danger" : "warn"} size="sm">
      {note.text}
    </Badge>
  );
}

function Chip({
  active,
  onClick,
  children,
  testId,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={testId}
      className={cn(
        "inline-flex min-h-[3rem] items-center gap-2 rounded-full border px-4 text-base font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-fg" : "border-line-strong bg-surface text-foreground hover:bg-ink-50"
      )}
    >
      {children}
    </button>
  );
}
