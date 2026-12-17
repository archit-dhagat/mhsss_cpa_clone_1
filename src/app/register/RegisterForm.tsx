"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Building2, Check, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/ui/InfoTip";
import { Input } from "@/components/ui/input";
import { Field, RequiredLegend, RequiredMark } from "@/components/ui/label";
import { safeNext } from "@/lib/safe-next";

type RoleChoice = "APPLICANT" | "PARENT";

const MIN_PASSWORD = 8;

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const hinted = params.get("as");
  // Adoption / foster intent: a parent account, then straight to the application form.
  const intent = params.get("intent");
  const familyIntent = intent === "adoption" || intent === "foster";
  const next = safeNext(params.get("next")) ?? (familyIntent ? `/adoption/apply?type=${intent}` : null);
  const initialRole: RoleChoice =
    familyIntent || hinted === "PARENT" || hinted === "parent" ? "PARENT" : "APPLICANT";

  const [role, setRole] = useState<RoleChoice>(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(undefined);
    if (password.length < MIN_PASSWORD) {
      setPasswordError(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setPasswordError(undefined);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Forgiving: stray spaces and capital letters in the email do not matter.
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "We could not create your account. Check the details and try again.");
        setBusy(false);
        return;
      }
      const home = data.redirectTo ?? (role === "PARENT" ? "/parent" : "/applicant");
      // Adoption pages are for parent / guardian accounts only.
      const target = next && (role === "PARENT" || !next.startsWith("/adoption")) ? next : home;
      router.push(target);
      router.refresh();
    } catch {
      setErr("We could not reach the service. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <RequiredLegend />
      {err && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-md border border-danger-200 bg-danger-50 px-4 py-3 text-base text-danger-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </div>
      )}

      <div role="group" aria-labelledby="register-role-label">
        <div className="mb-1.5 flex items-center gap-1">
          <span id="register-role-label" className="text-base font-medium text-foreground">
            I am a
            <RequiredMark />
          </span>
          <InfoTip label="About the two account types">
            Choose Provider if you run, or plan to open, a day care centre. Choose Parent if you want to apply for
            the childcare subsidy.
          </InfoTip>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <RoleTile
            selected={role === "APPLICANT"}
            onClick={() => setRole("APPLICANT")}
            icon={<Building2 className="h-5 w-5" />}
            title="Provider"
          />
          <RoleTile
            selected={role === "PARENT"}
            onClick={() => setRole("PARENT")}
            icon={<Users className="h-5 w-5" />}
            title="Parent"
          />
        </div>
      </div>

      <Field label="Full name" htmlFor="register-name" required>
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
      <Field label="Email" htmlFor="register-email" required>
        <Input
          id="register-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field
        label="Password"
        htmlFor="register-password"
        required
        info={`Use at least ${MIN_PASSWORD} characters. A short sentence you can remember works well.`}
        error={passwordError}
      >
        <Input
          id="register-password"
          type="password"
          name="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (passwordError && e.target.value.length >= MIN_PASSWORD) setPasswordError(undefined);
          }}
          aria-invalid={passwordError ? true : undefined}
          aria-describedby={passwordError ? "register-password-error" : undefined}
        />
      </Field>
      <Button type="submit" size="lg" loading={busy} className="w-full">
        Create account
      </Button>
    </form>
  );
}

function RoleTile({
  selected,
  onClick,
  icon,
  title,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex min-h-[3.25rem] items-center gap-2.5 rounded-lg border bg-surface px-3.5 text-left text-base font-semibold text-foreground shadow-xs transition-[border-color,background-color] duration-150",
        selected ? "border-primary bg-brand-50 ring-1 ring-primary" : "border-line-strong hover:border-ink-400"
      )}
    >
      <span aria-hidden="true" className={selected ? "text-brand-700" : "text-ink-500"}>
        {icon}
      </span>
      {title}
      {selected && <Check className="ml-auto h-5 w-5 text-brand-700" aria-hidden="true" />}
    </button>
  );
}
