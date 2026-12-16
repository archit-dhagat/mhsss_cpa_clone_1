import { APP_STATUS_LABEL, APP_STATUS_TONE, type AppStatus } from "@/lib/statuses";
import { Badge, type BadgeTone } from "@/components/ui/badge";

type Tone = "neutral" | "info" | "warn" | "success" | "danger";

/** Application status pill. The label carries the meaning; the dot and colour reinforce it. */
export function StatusBadge({ status }: { status: AppStatus | string }) {
  const tone = (APP_STATUS_TONE as Record<string, Tone>)[status] ?? "neutral";
  const label = (APP_STATUS_LABEL as Record<string, string>)[status] ?? status;
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}

export function GenericBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: Tone | BadgeTone;
}) {
  return <Badge tone={tone}>{children}</Badge>;
}
