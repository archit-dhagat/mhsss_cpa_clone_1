"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { nextForHome } from "@/lib/safe-next";

export function LoginForm({ error, next }: { error?: string; next?: string | null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | undefined>(error);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(undefined);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Forgiving: stray spaces and capital letters in the email do not matter.
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(
          res.status === 401
            ? "That email or password is not right. Check them and try again."
            : "We could not sign you in. Please try again."
        );
        setBusy(false);
        return;
      }
      const home = data.redirectTo || "/applicant";
      // A full load that replaces /login in the history: Back cannot return to a
      // stale sign-in form, and no page cached while signed out is reused.
      window.location.replace(nextForHome(next, home) ?? home);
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
          className="flex items-start gap-3 rounded-md border border-danger-200 bg-danger-50 px-4 py-3 text-base text-danger-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </div>
      )}
      <Field label="Email" htmlFor="login-email" required>
        <Input
          id="login-email"
          type="email"
          name="email"
          required
          autoFocus
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={err ? true : undefined}
        />
      </Field>
      <Field label="Password" htmlFor="login-password" required>
        <div className="relative">
          <Input
            id="login-password"
            type={showPassword ? "text" : "password"}
            name="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pr-24"
            aria-invalid={err ? true : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            className="tap-target absolute right-1 top-1/2 inline-flex h-10 -translate-y-1/2 items-center gap-1.5 rounded px-2.5 text-[0.9375rem] font-medium text-ink-700 transition-colors hover:bg-ink-100"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            {showPassword ? "Hide" : "Show"}
            <span className="sr-only"> password</span>
          </button>
        </div>
      </Field>
      <Button type="submit" size="lg" loading={busy} className="w-full">
        Sign in
      </Button>
    </form>
  );
}
