"use client";

import { useState } from "react";
import { AlertCircle, Building2, ClipboardCheck, Landmark, Loader2, Settings2, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { nextForHome } from "@/lib/safe-next";
import { InfoTip } from "@/components/ui/InfoTip";

export interface DemoPersona {
  role: "APPLICANT" | "REGULATOR" | "INSPECTOR" | "PARENT" | "ADMIN";
  title: string;
  email: string;
}

const ICONS: Record<DemoPersona["role"], React.ComponentType<{ className?: string }>> = {
  APPLICANT: Building2,
  REGULATOR: Landmark,
  INSPECTOR: ClipboardCheck,
  PARENT: Users,
  ADMIN: Settings2,
};

/**
 * One-click sign-in as a seeded demo user. Rendered only when the server sees
 * DEMO_MODE=true; it uses the normal sign-in endpoint.
 */
export function DemoPersonaPicker({
  personas,
  password,
  highlight,
  next,
}: {
  personas: DemoPersona[];
  password: string;
  highlight?: string;
  /** Validated return path after sign-in. */
  next?: string | null;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInAs(persona: DemoPersona) {
    setPending(persona.email);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: persona.email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(`The ${persona.title} sample account is not set up yet.`);
        setPending(null);
        return;
      }
      const home = data.redirectTo || "/";
      // A full load that replaces /login in the history: Back cannot return to a
      // stale sign-in form, and no page cached while signed out is reused.
      window.location.replace(nextForHome(next, home) ?? home);
    } catch {
      setError("We could not reach the service. Check your connection and try again.");
      setPending(null);
    }
  }

  return (
    <section aria-labelledby="demo-heading" className="mt-8 border-t border-line pt-6">
      <div className="flex items-center gap-1">
        <h2
          id="demo-heading"
          className="font-sans text-lg font-semibold tracking-normal text-foreground"
          style={{ fontVariationSettings: "normal" }}
        >
          Try the demonstration
        </h2>
        <InfoTip label="About the demonstration">
          Choose a role to sign in as a sample user. No password is needed. Everything you see is sample data.
        </InfoTip>
        <Badge tone="gold" className="ml-auto">
          Demo
        </Badge>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-3 rounded-md border border-danger-200 bg-danger-50 px-4 py-3 text-base text-danger-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <ul className="mt-4 grid grid-cols-1 gap-2 sm:auto-rows-fr sm:grid-cols-2">
        {personas.map((persona, i) => {
          const Icon = ICONS[persona.role];
          const isPending = pending === persona.email;
          // Only the first entry for the highlighted role (the default account for it).
          const emphasised = highlight === persona.role && personas.findIndex((p) => p.role === persona.role) === i;
          // An odd last entry spans both columns so the grid has no gap.
          const spanLast = i === personas.length - 1 && personas.length % 2 === 1;
          return (
            <li key={persona.email} className={cn(spanLast && "sm:col-span-2")}>
              <button
                type="button"
                onClick={() => signInAs(persona)}
                disabled={pending !== null}
                aria-busy={isPending || undefined}
                className={cn(
                  "flex h-full min-h-[3.25rem] w-full items-center gap-3 rounded-lg border bg-surface px-3.5 py-2 text-left text-base font-semibold text-foreground shadow-xs transition-[border-color,background-color] duration-150",
                  "hover:border-brand-400 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60",
                  emphasised ? "border-primary ring-1 ring-primary" : "border-line-strong"
                )}
              >
                <span aria-hidden="true" className="text-brand-700">
                  {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
                </span>
                {persona.title}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
