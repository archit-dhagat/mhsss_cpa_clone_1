/** Page title of a Security and audit page. The breadcrumb above it leads back. */
export function SubPageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {children}
    </div>
  );
}

/** "OPEN_ITEM" → "Open item" for enum values without an explicit label. */
export function plain(v: string | null | undefined): string {
  if (!v) return "—";
  const s = v.toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
