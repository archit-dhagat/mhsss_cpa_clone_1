"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, Users } from "lucide-react";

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
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Registration failed");
      setBusy(false);
      return;
    }
    router.push(data.redirectTo ?? (role === "PARENT" ? "/parent" : "/applicant"));
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {err && (
        <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {err}
        </div>
      )}

      <div>
        <label className="label">I'm registering as a…</label>
        <div className="grid grid-cols-2 gap-2">
          <RoleTile
            selected={role === "APPLICANT"}
            onClick={() => setRole("APPLICANT")}
            icon={<Building2 className="h-5 w-5" />}
            title="Provider"
            subtitle="Apply for a license, run a daycare or family home"
          />
          <RoleTile
            selected={role === "PARENT"}
            onClick={() => setRole("PARENT")}
            icon={<Users className="h-5 w-5" />}
            title="Parent / Family"
            subtitle="Apply for family subsidy, manage child care"
          />
        </div>
      </div>

      <div>
        <label className="label">Full name</label>
        <input
          type="text"
          className="input"
          required
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div>
        <label className="label">Email</label>
        <input
          type="email"
          className="input"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div>
        <label className="label">Password</label>
        <input
          type="password"
          className="input"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
        />
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Creating account…" : `Create ${role === "PARENT" ? "parent" : "provider"} account`}
      </button>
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
      onClick={onClick}
      aria-pressed={selected}
      className={`text-left rounded-lg border p-3 transition ${
        selected
          ? "border-navy-900 bg-navy-50 ring-2 ring-navy-900"
          : "border-slate-200 hover:border-slate-300 bg-white"
      }`}
    >
      <div className={`flex items-center gap-2 ${selected ? "text-navy-900" : "text-slate-700"}`}>
        {icon}
        <div className="font-bold text-sm">{title}</div>
      </div>
      <div className="text-xs text-slate-600 mt-1 leading-snug">{subtitle}</div>
    </button>
  );
}
