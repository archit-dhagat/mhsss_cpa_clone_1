import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** Back link to the Security and audit home plus the page title. */
export function SubPageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Link
        href="/admin/compliance"
        className="inline-flex min-h-[3rem] items-center gap-1 text-base font-medium text-brand-700 hover:underline"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Security and audit
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-3xl font-semibold">{title}</h1>
        {children}
      </div>
    </div>
  );
}

/** "OPEN_ITEM" → "Open item" for enum values without an explicit label. */
export function plain(v: string | null | undefined): string {
  if (!v) return "—";
  const s = v.toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
