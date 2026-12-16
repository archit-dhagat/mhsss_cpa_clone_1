"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Building2, ClipboardCheck, Landmark, Loader2, Settings2, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";

export interface DemoPersona {
  role: "APPLICANT" | "REGULATOR" | "INSPECTOR" | "PARENT" | "ADMIN";
  title: string;
  description: string;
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
}: {
  personas: DemoPersona[];
  password: string;
  highlight?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInAs(persona: DemoPersona) {
    setPending(persona.role);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: persona.email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(`The ${persona.title} demo account is not available. Seed the database and try again.`);
        setPending(null);
        return;
      }
      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("We could not reach the service. Check your connection and try again.");
      setPending(null);
    }
  }

  return (
    <section aria-labelledby="demo-heading" className="mt-9 border-t border-line pt-6">
      <div className="flex items-center justify-between gap-3">
        <h2
          id="demo-heading"
          className="font-sans text-sm font-semibold tracking-normal text-foreground"
          style={{ fontVariationSettings: "normal" }}
        >
          Explore the demonstration
        </h2>
        <Badge tone="gold" size="sm">
          Demo mode
        </Badge>
      </div>
      <p className="mt-1 text-[0.8125rem] text-muted">Choose a role to sign in with sample data. No password needed.</p>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {personas.map((persona) => {
          const Icon = ICONS[persona.role];
          const isPending = pending === persona.role;
          const emphasised = highlight === persona.role;
          return (
            <li key={persona.role} className={cn(persona.role === "ADMIN" && "sm:col-span-2")}>
              <button
                type="button"
                onClick={() => signInAs(persona)}
                disabled={pending !== null}
                aria-busy={isPending || undefined}
                className={cn(
                  "group flex h-full min-h-[3.75rem] w-full items-center gap-3 rounded-lg border bg-surface px-3 py-2.5 text-left shadow-xs transition-[border-color,box-shadow,background-color] duration-150",
                  "hover:border-brand-300 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60",
                  emphasised ? "border-brand-400 ring-1 ring-brand-400" : "border-line"
                )}
              >
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200"
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">{persona.title}</span>
                  <span className="block text-xs leading-snug text-muted">{persona.description}</span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-ink-400 transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-700"
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
