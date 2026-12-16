import { APP_STATUS_LABEL, APP_STATUS_TONE, type AppStatus } from "@/lib/statuses";

const TONE_CLASS = {
  neutral: "badge-neutral",
  info: "badge-info",
  warn: "badge-warn",
  success: "badge-success",
  danger: "badge-danger",
} as const;

export function StatusBadge({ status }: { status: AppStatus | string }) {
  const tone = (APP_STATUS_TONE as Record<string, keyof typeof TONE_CLASS>)[status] ?? "neutral";
  const label = (APP_STATUS_LABEL as Record<string, string>)[status] ?? status;
  return <span className={TONE_CLASS[tone]}>{label}</span>;
}

export function GenericBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: keyof typeof TONE_CLASS;
}) {
  return <span className={TONE_CLASS[tone]}>{children}</span>;
}
