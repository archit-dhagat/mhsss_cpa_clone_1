"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, RequiredLegend } from "@/components/ui/label";
import { Choice } from "@/components/staff/Choice";
import { EIdSignIn } from "@/components/auth/EIdSignIn";
import { STAFF_ROLES, STAFF_ROLE_LABEL, roleNeedsRegions, type StaffRole } from "@/lib/staff-users";
import { RegionPicker } from "../RegionPicker";
import { sendJson } from "../UsersTable";

type Errors = Partial<Record<"email" | "name" | "role" | "regions", string>>;

export function InviteForm() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState<StaffRole | "">("");
  const [regions, setRegions] = React.useState<string[]>([]);
  const [errors, setErrors] = React.useState<Errors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const needs = role !== "" && roleNeedsRegions(role);

  function validate(): Errors {
    const e: Errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email address.";
    if (name.trim().length < 2) e.name = "Enter the person's full name.";
    if (!role) e.role = "Choose a role.";
    if (needs && regions.length === 0) e.regions = "Choose at least one region.";
    return e;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setFormError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setBusy(true);
    const r = await sendJson("POST", "/api/admin/users", {
      email: email.trim(),
      name: name.trim(),
      role,
      regionIds: needs ? regions : [],
    });
    if (!r.ok) {
      setBusy(false);
      setFormError(r.error);
      return;
    }
    router.push(`/admin/users?invited=${encodeURIComponent(r.data.id)}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate className="card max-w-3xl overflow-hidden" aria-label="Invite user">
      <div className="card-body space-y-5">
        <EIdSignIn label="Connect with MyGuyana e-ID" dividerLabel="or invite by email" className="" />
        <RequiredLegend />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" htmlFor="invite-email" required error={errors.email}>
            <Input
              id="invite-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "invite-email-error" : undefined}
            />
          </Field>
          <Field label="Full name" htmlFor="invite-name" required error={errors.name}>
            <Input
              id="invite-name"
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "invite-name-error" : undefined}
            />
          </Field>
        </div>
        <div>
          <Choice
            label="Role"
            name="invite-role"
            required
            value={role}
            onChange={(v) => setRole(v as StaffRole)}
            options={STAFF_ROLES.map((r) => ({ value: r, label: STAFF_ROLE_LABEL[r] }))}
          />
          {errors.role && (
            <p role="alert" className="mt-1.5 text-[0.9375rem] font-medium text-danger-700">
              {errors.role}
            </p>
          )}
        </div>
        {needs && <RegionPicker idPrefix="invite-region" value={regions} onChange={setRegions} error={errors.regions} />}
        {formError && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 text-base text-danger-700"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        )}
      </div>
      <div className="card-footer flex flex-wrap items-center justify-end gap-3">
        <Link href="/admin/users" className="btn border border-line-strong bg-surface text-foreground shadow-xs hover:bg-ink-50">
          Cancel
        </Link>
        <Button type="submit" loading={busy}>
          {!busy && <Send aria-hidden="true" />}
          Send invite
        </Button>
      </div>
    </form>
  );
}
