"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { fmtDate } from "@/lib/format";
import { REGIONS } from "@/lib/guyana";

export interface QueueRow {
  id: string;
  caseNumber: string | null;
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

/** Officer work queue: search, region select and status tabs over a table on wide screens and cards on phones. */
export function WorkQueue({
  rows,
  initialGroup = "all",
  hrefBase = "/regulator/applications",
  showClosedInAll = true,
  regionIds,
}: {
  rows: QueueRow[];
  initialGroup?: string;
  hrefBase?: string;
  /** When false, the first tab reads "Open" and hides closed cases (dashboard work queue). */
  showClosedInAll?: boolean;
  /** Regions the viewer may filter by (null = all ten). The select is hidden when fewer than two. */
  regionIds?: string[] | null;
}) {
  const [group, setGroup] = React.useState(initialGroup);
  const [region, setRegion] = React.useState("all");
  const [q, setQ] = React.useState("");
  const uid = React.useId();
  const searchId = `${uid}-search`;
  const regionId = `${uid}-region`;
  const panelId = `${uid}-results`;

  const regionOptions = React.useMemo(() => {
    if (regionIds === undefined) {
      const present = new Set(rows.map((r) => r.regionId));
      return REGIONS.filter((r) => present.has(r.id));
    }
    return regionIds === null ? REGIONS : REGIONS.filter((r) => regionIds.includes(r.id));
  }, [regionIds, rows]);

  // "Open" hides finished cases: refused, revoked, withdrawn and licensed (see the Licensed
  // and Closed tabs). Provisional stays open: it can still be re-assessed to a full licence.
  const closed = [...STATUS_GROUPS.find((g) => g.id === "closed")!.statuses, "LICENSED"];
  const inGroup = React.useCallback(
    (r: QueueRow, g: string) => {
      if (g === "all") return showClosedInAll || !closed.includes(r.status);
      return STATUS_GROUPS.find((x) => x.id === g)?.statuses.includes(r.status) ?? false;
    },
    [closed, showClosedInAll],
  );

  const regionRows = rows.filter((r) => region === "all" || r.regionId === region);
  const visible = regionRows.filter((r) => {
    if (!inGroup(r, group)) return false;
    const t = q.trim().toLowerCase();
    if (!t) return true;
    return (
      r.centre.toLowerCase().includes(t) ||
      r.provider.toLowerCase().includes(t) ||
      r.type.toLowerCase().includes(t) ||
      (r.caseNumber ?? "").toLowerCase().includes(t)
    );
  });

  const groups = [{ id: "all", label: showClosedInAll ? "All" : "Open" }, ...STATUS_GROUPS].map((g) => ({
    ...g,
    count: regionRows.filter((r) => inGroup(r, g.id)).length,
  }));

  const filtered = q.trim() !== "" || region !== "all";
  const clear = () => {
    setQ("");
    setRegion("all");
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-md sm:flex-1">
            <label htmlFor={searchId} className="sr-only">
              Search centre, provider or case number
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              className="input min-h-[2.75rem] py-2 pl-9 text-[0.9375rem]"
              placeholder="Centre, provider or case number"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {regionOptions.length > 1 && (
            <div className="sm:w-72">
              <label htmlFor={regionId} className="sr-only">
                Region
              </label>
              <select
                id={regionId}
                className="input min-h-[2.75rem] py-2 text-[0.9375rem]"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
              >
                <option value="all">All regions</option>
                {regionOptions.map((r) => (
                  <option key={r.id} value={r.id}>
                    Region {r.number} · {r.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {filtered && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex min-h-[2.75rem] items-center gap-1.5 self-start rounded-md px-2 text-sm font-medium text-brand-700 transition-colors duration-150 hover:bg-ink-50 hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:self-auto"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>

        <StatusTabs groups={groups} value={group} onChange={setGroup} panelId={panelId} />
      </div>

      <div id={panelId} role="tabpanel" aria-label="Applications">
        {visible.length === 0 ? (
          <EmptyState title="No applications" />
        ) : (
          <>
            {/* Wide screens: table */}
            <div className="card hidden overflow-hidden md:block">
              <table className="table">
                <thead>
                  <tr>
                    <th>Case number</th>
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
                      <td className="whitespace-nowrap font-mono text-sm text-muted">{r.caseNumber ?? "—"}</td>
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
                      {r.caseNumber && <p className="font-mono text-sm text-muted">{r.caseNumber}</p>}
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

function StatusTabs({
  groups,
  value,
  onChange,
  panelId,
}: {
  groups: { id: string; label: string; count: number }[];
  value: string;
  onChange: (id: string) => void;
  panelId: string;
}) {
  const listRef = React.useRef<HTMLDivElement>(null);
  const [fade, setFade] = React.useState(false);

  const measure = React.useCallback(() => {
    const el = listRef.current;
    if (el) setFade(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
  }, []);

  React.useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // Keep the selected tab in view on narrow screens.
  React.useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [value]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = groups.findIndex((g) => g.id === value);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % groups.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + groups.length) % groups.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = groups.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(groups[next].id);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div className="relative border-b border-line">
      <div
        ref={listRef}
        role="tablist"
        aria-label="Status"
        onScroll={measure}
        onKeyDown={onKeyDown}
        className="-mb-px flex snap-x snap-mandatory gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {groups.map((g) => {
          const active = g.id === value;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              id={`${panelId}-tab-${g.id}`}
              aria-selected={active}
              aria-controls={panelId}
              tabIndex={active ? 0 : -1}
              data-testid={`chip-${g.id}`}
              onClick={() => onChange(g.id)}
              className={cn(
                "inline-flex min-h-[2.75rem] shrink-0 snap-start items-center gap-2 whitespace-nowrap border-b-2 px-3 text-[0.9375rem] font-medium transition-[color,border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus",
                active ? "border-primary text-brand-700" : "border-transparent text-muted hover:border-line-strong hover:text-foreground",
              )}
            >
              {g.label}
              <span
                className={cn(
                  "tabular min-w-[1.5rem] rounded px-1.5 text-center text-xs font-semibold leading-5 transition-colors duration-150",
                  active ? "bg-primary/10 text-brand-700" : "bg-sunken text-muted",
                )}
              >
                {g.count}
              </span>
            </button>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-background to-transparent transition-opacity duration-150",
          fade ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
