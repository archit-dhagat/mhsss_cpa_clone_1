import { STANDARD_AREAS } from "@/lib/standards";
import { ConfigSection, IllustrativeNote } from "../_lib/config";

export default function StandardsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Minimum Standards</h1>
      <IllustrativeNote />
      <ConfigSection title="Assessment areas" description="Used on the inspector's assessment form.">
        <ul className="divide-y divide-line">
          {STANDARD_AREAS.map((a, i) => (
            <li key={a.code} className="flex gap-4 px-5 py-4 sm:px-6">
              <span
                aria-hidden="true"
                className="tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700"
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-base font-semibold text-foreground">{a.label}</p>
                <p className="mt-0.5 text-[0.9375rem] text-muted">{a.examples.join(" · ")}</p>
              </div>
            </li>
          ))}
        </ul>
      </ConfigSection>
    </div>
  );
}
