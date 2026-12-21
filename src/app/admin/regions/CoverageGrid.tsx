"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

export type CoverageStaff = { id: string; name: string; roleLabel: string; regionIds: string[] };
export type CoverageRegion = { id: string; number: number; name: string };

/** Staff × region grid. Each row saves through the audited user update (PATCH /api/admin/users/[id]). */
export function CoverageGrid({ staff, regions }: { staff: CoverageStaff[]; regions: CoverageRegion[] }) {
  return (
    <div className="card overflow-hidden">
      <Table className="min-w-[56rem]">
        <TableHeader>
          <TableRow>
            <TableHead>Staff member</TableHead>
            {regions.map((r) => (
              <TableHead key={r.id} className="w-12 text-center" title={r.name}>
                R{r.number}
              </TableHead>
            ))}
            <TableHead className="w-28">
              <span className="sr-only">Save</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {staff.map((s) => (
            <CoverageRow key={s.id} staff={s} regions={regions} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function CoverageRow({ staff, regions }: { staff: CoverageStaff; regions: CoverageRegion[] }) {
  const router = useRouter();
  const [picked, setPicked] = React.useState<string[]>(staff.regionIds);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Take the saved value again after a refresh.
  const savedKey = staff.regionIds.join(",");
  React.useEffect(() => {
    setPicked(savedKey ? savedKey.split(",") : []);
  }, [savedKey]);

  const dirty = [...picked].sort().join(",") !== [...staff.regionIds].sort().join(",");
  const empty = picked.length === 0;

  function toggle(id: string) {
    setError(null);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${staff.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ regionIds: picked }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save.");
        return;
      }
      toast.success(`Regions saved for ${staff.name}`);
      router.refresh();
    } catch {
      setError("Could not save. Check the connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <TableRow data-testid={`coverage-${staff.id}`}>
      <th scope="row" className="border-b border-line px-4 py-3.5 text-left font-normal [tr:last-child>&]:border-b-0">
        <span className="block font-medium text-foreground">{staff.name}</span>
        <span className="block text-sm text-muted">{staff.roleLabel}</span>
        {(error || (dirty && empty)) && (
          <span role="alert" className="mt-1 block text-sm text-danger-700">
            {error ?? "Choose at least one region."}
          </span>
        )}
      </th>
      {regions.map((r) => (
        <td key={r.id} className="text-center">
          <input
            type="checkbox"
            className="h-5 w-5 cursor-pointer accent-[rgb(var(--primary))]"
            checked={picked.includes(r.id)}
            onChange={() => toggle(r.id)}
            disabled={saving}
            aria-label={`${staff.name} covers Region ${r.number}, ${r.name}`}
          />
        </td>
      ))}
      <td className="text-right">
        {dirty && (
          <Button size="sm" onClick={save} disabled={saving || empty}>
            {saving ? "Saving…" : "Save"}
          </Button>
        )}
      </td>
    </TableRow>
  );
}
