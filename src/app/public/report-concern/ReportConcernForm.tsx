"use client";

import * as React from "react";
import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, RequiredLegend } from "@/components/ui/label";
import { REGIONS } from "@/lib/guyana";
import { telHref as tel } from "@/lib/phone";

/*
 * DEMONSTRATION ONLY. This form never calls an API and never stores
 * anything: on submit it validates in the browser and shows a confirmation
 * that says the report was not sent.
 */

const EITHER = "Give the child's approximate age, or where they live or go to school. At least one is needed.";

const AGE_OR_WHERE = "Give the child's approximate age, or where they live or go to school.";

type Errors = Partial<Record<"rc-region" | "rc-what" | "rc-where" | "rc-age", string>>;

/** Summary entries in form order, each message once (age and place share one message). */
function summaryItems(errors: Errors): [keyof Errors, string][] {
  const order: (keyof Errors)[] = ["rc-age", "rc-region", "rc-where", "rc-what"];
  const seen = new Set<string>();
  const out: [keyof Errors, string][] = [];
  for (const id of order) {
    const msg = errors[id];
    if (!msg || seen.has(msg)) continue;
    seen.add(msg);
    out.push([id, msg]);
  }
  return out;
}


export function ReportConcernForm({ hotlines }: { hotlines: { mhsss: string; cpa: string; police: string } }) {
  const [anonymous, setAnonymous] = React.useState(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const [reference, setReference] = React.useState<string | null>(null);
  const summary = React.useRef<HTMLDivElement | null>(null);
  const done = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (reference) done.current?.focus();
  }, [reference]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (k: string) => String(data.get(k) ?? "").trim();
    const next: Errors = {};
    if (!value("region")) next["rc-region"] = "Choose a region.";
    if (!value("what")) next["rc-what"] = "Tell us what happened or what you are worried about.";
    if (!value("age") && !value("where")) {
      // One problem, marked on both fields: the summary lists it once (see summaryItems).
      next["rc-age"] = AGE_OR_WHERE;
      next["rc-where"] = AGE_OR_WHERE;
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    setReference(`DEMO-${Math.floor(100000 + Math.random() * 900000)}`);
  }

  const inv = (id: keyof Errors) =>
    errors[id] ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {};
  const errorList = summaryItems(errors);

  // Editing a field clears its message; Submit checks again. Age and place clear together.
  function onInput(e: React.FormEvent<HTMLFormElement>) {
    const id = (e.target as HTMLElement).id as keyof Errors;
    if (!errors[id]) return;
    setErrors((prev) => {
      const n = { ...prev };
      delete n[id];
      if (id === "rc-age" || id === "rc-where") {
        delete n["rc-age"];
        delete n["rc-where"];
      }
      return n;
    });
  }

  if (reference) {
    return (
      <div ref={done} tabIndex={-1} role="status" className="card overflow-hidden p-5 outline-none sm:p-6">
        <p className="-mx-5 -mt-5 mb-5 flex items-center gap-2 rounded-t-xl bg-danger-700 px-5 py-2 text-sm font-semibold text-paper sm:-mx-6 sm:-mt-6 sm:px-6">
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          Demonstration form — reports are not sent
        </p>
        <div className="flex items-start gap-3">
          <CircleCheck className="mt-0.5 h-6 w-6 shrink-0 text-warning-700" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-foreground">Demonstration only — this report was not sent.</h3>
            <p className="mt-2 text-base text-foreground">
              Example reference: <span className="font-mono font-semibold">{reference}</span>
            </p>
            <p className="mt-4 text-base text-foreground">To report a real concern, call:</p>
            <ul className="mt-2 space-y-1 text-base text-foreground">
              <li>
                MHSSS hotline:{" "}
                <a href={tel(hotlines.mhsss)} className="font-semibold underline underline-offset-4">
                  {hotlines.mhsss}
                </a>{" "}
                (free, 24 hours)
              </li>
              <li>
                CPA after-hours hotline:{" "}
                <a href={tel(hotlines.cpa)} className="font-semibold underline underline-offset-4">
                  {hotlines.cpa}
                </a>
              </li>
              <li>
                Police:{" "}
                <a href={tel(hotlines.police)} className="font-semibold underline underline-offset-4">
                  {hotlines.police}
                </a>
              </li>
            </ul>
            <button type="button" className="btn-outline mt-6 h-12" onClick={() => setReference(null)}>
              Start again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} onInput={onInput} onChange={onInput} className="card space-y-5 overflow-hidden p-5 sm:p-6" aria-label="Report a concern (demonstration)">
        <p className="-mx-5 -mt-5 flex items-center gap-2 rounded-t-xl bg-danger-700 px-5 py-2 text-sm font-semibold text-paper sm:-mx-6 sm:-mt-6 sm:px-6">
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          Demonstration form — reports are not sent
        </p>
      {errorList.length > 0 && (
        <div
          ref={summary}
          tabIndex={-1}
          role="alert"
          className="flex items-start gap-3 rounded-md border border-danger-200 bg-danger-50 px-4 py-3 text-base text-danger-700 outline-none"
        >
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Check the form</p>
            <ul className="mt-1 list-disc pl-5">
              {errorList.map(([id, msg]) => (
                <li key={id}>
                  <a href={`#${id}`} className="underline underline-offset-4">
                    {msg}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <RequiredLegend />

      <fieldset className="space-y-5">
        <legend className="text-lg font-semibold text-foreground">About the child</legend>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Child's name" htmlFor="rc-name" optional>
            <input id="rc-name" name="name" className="input" autoComplete="off" />
          </Field>
          <Field label="Approximate age" htmlFor="rc-age" info={EITHER} error={errors["rc-age"]}>
            <input id="rc-age" name="age" inputMode="numeric" className="input" {...inv("rc-age")} />
          </Field>
        </div>
        <Field label="Region" htmlFor="rc-region" required error={errors["rc-region"]}>
          <select id="rc-region" name="region" defaultValue="" className="input" {...inv("rc-region")}>
            <option value="">Choose a region</option>
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                Region {r.number} · {r.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Where the child lives or goes to school" htmlFor="rc-where" info={EITHER} error={errors["rc-where"]}>
          <input id="rc-where" name="where" className="input" {...inv("rc-where")} />
        </Field>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-semibold text-foreground">Your concern</legend>
        <Field label="What happened, or what you're worried about, and when" htmlFor="rc-what" required error={errors["rc-what"]}>
          <textarea id="rc-what" name="what" rows={5} className="input min-h-[8rem]" {...inv("rc-what")} />
        </Field>
        <Field label="Name or description of the suspected abuser" htmlFor="rc-abuser" optional>
          <input id="rc-abuser" name="abuser" className="input" autoComplete="off" />
        </Field>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-semibold text-foreground">About you</legend>
        <label htmlFor="rc-anon" className="flex min-h-[3rem] cursor-pointer items-center gap-3 text-base text-foreground">
          <Checkbox id="rc-anon" checked={anonymous} onCheckedChange={(c) => setAnonymous(c === true)} />
          Report anonymously
        </label>
        {!anonymous && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Your name" htmlFor="rc-you" optional className="sm:col-span-2">
              <input id="rc-you" name="reporterName" className="input" autoComplete="name" />
            </Field>
            <Field label="Phone" htmlFor="rc-phone" optional>
              <input id="rc-phone" name="reporterPhone" type="tel" className="input" autoComplete="tel" />
            </Field>
            <Field label="Email" htmlFor="rc-email" optional>
              <input id="rc-email" name="reporterEmail" type="email" className="input" autoComplete="email" />
            </Field>
          </div>
        )}
      </fieldset>

      <div className="pt-2">
        <button type="submit" className="btn-accent h-12 px-6 text-lg font-semibold">
          Submit report
        </button>
      </div>
    </form>
  );
}
