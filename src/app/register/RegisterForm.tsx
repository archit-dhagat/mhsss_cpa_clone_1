"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Building2, Check, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

type RoleChoice = "APPLICANT" | "PARENT";

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const hinted = params.get("as");
  const initialRole: RoleChoice =
    hinted === "PARENT" || hinted === "parent" ? "PARENT" : "APPLICANT";

  const [role, setRole] = useState<RoleChoice>(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | undefined>();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(undefined);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "We could not create your account. Check the details and try again.");
        setBusy(false);
        return;
      }
      router.push(data.redirectTo ?? (role === "PARENT" ? "/parent" : "/applicant"));
      router.refresh();
    } catch {
      setErr("We could not reach the service. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {err && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </div>
      )}

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-foreground">I am registering as a</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <RoleTile
            selected={role === "APPLICANT"}
            onClick={() => setRole("APPLICANT")}
            icon={<Building2 className="h-4 w-4" />}
            title="Provider"
            subtitle="I run, or plan to open, a day care centre"
          />
          <RoleTile
            selected={role === "PARENT"}
            onClick={() => setRole("PARENT")}
            icon={<Users className="h-4 w-4" />}
            title="Parent"
            subtitle="I want to apply for the childcare subsidy"
          />
        </div>
      </fieldset>

      <Field label="Full name" htmlFor="register-name">
        <Input
          id="register-name"
          type="text"
          name="name"
          required
          autoFocus
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field label="Email" htmlFor="register-email">
        <Input
          id="register-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </Field>
      <Field label="Password" htmlFor="register-password" hint="At least 8 characters.">
        <Input
          id="register-password"
          type="password"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-describedby="register-password-hint"
        />
      </Field>
      <Button type="submit" size="lg" loading={busy} className="w-full">
        {busy ? "Creating account" : `Create ${role === "PARENT" ? "parent" : "provider"} account`}
      </Button>
    </form>
  );
}

function RoleTile({
  selected,
  onClick,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "relative rounded-lg border bg-surface p-3 text-left shadow-xs transition-[border-color,box-shadow,background-color] duration-150",
        selected ? "border-primary bg-brand-50 ring-1 ring-primary" : "border-line-strong hover:border-ink-400"
      )}
    >
      <span className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-md ring-1 ring-inset",
            selected ? "bg-primary text-primary-fg ring-primary" : "bg-ink-100 text-ink-600 ring-ink-200"
          )}
        >
          {icon}
        </span>
        <span className="text-sm font-semibold text-foreground">{title}</span>
        {selected && <Check className="ml-auto h-4 w-4 text-brand-700" aria-hidden="true" />}
      </span>
      <span className="mt-2 block text-xs leading-snug text-muted">{subtitle}</span>
    </button>
  );
}
