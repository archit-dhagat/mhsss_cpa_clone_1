"use client";

import * as React from "react";
import { Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Choice } from "@/components/staff/Choice";
import { ConfirmAction } from "@/components/staff/ConfirmAction";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/cn";
import {
  STAFF_ROLES,
  STAFF_ROLE_LABEL,
  USER_STATUSES,
  USER_STATUS_LABEL,
  USER_STATUS_TONE,
  roleNeedsRegions,
  type StaffRole,
  type UserStatus,
} from "@/lib/staff-users";
import { RegionPicker } from "./RegionPicker";

export interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: UserStatus;
  regionIds: string[];
}

/** JSON request to the admin Users API. Never throws; same shape as postJson. */
export async function sendJson(
  method: "POST" | "PATCH" | "DELETE",
  url: string,
  body?: unknown
): Promise<{ ok: true; data: any } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const fallback =
        res.status === 401 ? "Your session has ended. Sign in again." : res.status === 403 ? "You do not have access to this action." : `Request failed (${res.status})`;
      return { ok: false, error: typeof data?.error === "string" ? data.error : fallback };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
}

/** "All regions", "Region 4" or "Regions 1–3, 5" (runs collapsed to ranges). */
function regionText(r: StaffRow): string {
  if (r.role === "ADMIN" || r.regionIds.length === 10) return "All regions";
  if (r.regionIds.length === 0) return "None";
  const nums = r.regionIds.map((id) => Number(id.replace(/^R/, ""))).sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < nums.length; i++) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    parts.push(j - i >= 2 ? `${nums[i]}\u2013${nums[j]}` : nums.slice(i, j + 1).join(", "));
    i = j;
  }
  return `${nums.length === 1 ? "Region" : "Regions"} ${parts.join(", ")}`;
}

const DANGER_OUTLINE = "border border-line-strong bg-surface text-danger-700 shadow-xs hover:bg-danger-50";

export function UsersTable({
  rows,
  currentUserId,
  initialRole,
  initialStatus,
  highlightId,
}: {
  rows: StaffRow[];
  currentUserId: string;
  initialRole: StaffRole | "all";
  initialStatus: UserStatus | "all";
  highlightId?: string;
}) {
  const [role, setRole] = React.useState<string>(initialRole);
  const [status, setStatus] = React.useState<string>(initialStatus);
  const uid = React.useId();

  const visible = rows.filter((r) => (role === "all" || r.role === role) && (status === "all" || r.status === status));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:w-64">
          <label htmlFor={`${uid}-role`} className="sr-only">
            Role
          </label>
          <select
            id={`${uid}-role`}
            className="input min-h-[2.75rem] py-2 text-[0.9375rem]"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="all">All roles</option>
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {STAFF_ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:w-48">
          <label htmlFor={`${uid}-status`} className="sr-only">
            Status
          </label>
          <select
            id={`${uid}-status`}
            className="input min-h-[2.75rem] py-2 text-[0.9375rem]"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {USER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {USER_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <p className="text-[0.9375rem] text-muted sm:ml-auto" aria-live="polite">
          {visible.length} of {rows.length}
        </p>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={<Users />} title="No users match" />
      ) : (
        <div className="card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Regions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((r) => (
                <TableRow key={r.id} className={cn(r.id === highlightId && "bg-success-50/60")}>
                  <TableCell className="whitespace-nowrap">
                    <span className="block font-medium text-foreground">
                      {r.name}
                      {r.id === currentUserId && <span className="ml-2 text-sm font-normal text-muted">(you)</span>}
                    </span>
                    <span className="block text-sm text-muted">{r.email}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{STAFF_ROLE_LABEL[r.role]}</TableCell>
                  <TableCell className="whitespace-nowrap">{regionText(r)}</TableCell>
                  <TableCell>
                    <Badge tone={USER_STATUS_TONE[r.status]} dot>
                      {USER_STATUS_LABEL[r.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="w-px whitespace-nowrap">
                    <RowActions row={r} self={r.id === currentUserId} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function RowActions({ row, self }: { row: StaffRow; self: boolean }) {
  const url = `/api/admin/users/${row.id}`;
  return (
    <div className="flex items-center justify-end gap-2">
      {!self && row.status !== "DISABLED" && <EditUser row={row} />}
      {row.status === "INVITED" && (
        <>
          <ConfirmAction
            label="Resend"
            variant="secondary"
            size="sm"
            title="Resend invite"
            description={row.email}
            confirmLabel="Resend invite"
            successMessage={`Invite resent to ${row.email}`}
            onConfirm={() => sendJson("POST", `${url}/resend`)}
            testId={`resend-${row.id}`}
          />
          <ConfirmAction
            label="Cancel"
            variant="danger"
            size="sm"
            className={DANGER_OUTLINE}
            title="Cancel invite"
            description={row.email}
            confirmLabel="Cancel invite"
            successMessage={(d) => (d?.outcome === "deleted" ? "Invite cancelled" : "Invite cancelled, account disabled")}
            onConfirm={() => sendJson("DELETE", url)}
            testId={`cancel-${row.id}`}
          />
        </>
      )}
      {row.status === "ACTIVE" && !self && (
        <ConfirmAction
          label="Disable"
          variant="danger"
          size="sm"
          className={DANGER_OUTLINE}
          title={`Disable ${row.name}`}
          description="This account will not be able to sign in."
          confirmLabel="Disable account"
          successMessage={`${row.name} disabled`}
          onConfirm={() => sendJson("PATCH", url, { status: "DISABLED" })}
          testId={`disable-${row.id}`}
        />
      )}
      {row.status === "DISABLED" && (
        <ConfirmAction
          label="Enable"
          variant="secondary"
          size="sm"
          title={`Enable ${row.name}`}
          confirmLabel="Enable account"
          successMessage={`${row.name} enabled`}
          onConfirm={() => sendJson("PATCH", url, { status: "ACTIVE" })}
          testId={`enable-${row.id}`}
        />
      )}
    </div>
  );
}

function EditUser({ row }: { row: StaffRow }) {
  const [role, setRole] = React.useState<StaffRole>(row.role);
  const [regions, setRegions] = React.useState<string[]>(row.regionIds);
  const needs = roleNeedsRegions(role);
  const valid = !needs || regions.length > 0;

  return (
    <ConfirmAction
      label="Edit"
      variant="secondary"
      size="sm"
      title={`Edit ${row.name}`}
      description={row.email}
      confirmLabel="Save changes"
      successMessage={`${row.name} updated`}
      canConfirm={valid}
      onOpenChange={(open) => {
        if (open) {
          setRole(row.role);
          setRegions(row.regionIds);
        }
      }}
      onConfirm={() => sendJson("PATCH", `/api/admin/users/${row.id}`, needs ? { role, regionIds: regions } : { role })}
      testId={`edit-${row.id}`}
    >
      <Choice
        label="Role"
        name={`role-${row.id}`}
        required
        value={role}
        onChange={(v) => setRole(v as StaffRole)}
        options={STAFF_ROLES.map((r) => ({ value: r, label: STAFF_ROLE_LABEL[r] }))}
      />
      {needs && <RegionPicker compact idPrefix={`edit-${row.id}`} value={regions} onChange={setRegions} />}
    </ConfirmAction>
  );
}
