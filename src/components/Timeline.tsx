import { fmtDateTime } from "@/lib/format";
import { humanStatus } from "@/lib/statuses";
import { ArrowRight, CheckCircle2, ClipboardCheck, FileText, FileUp, Flame, MessageSquare, ScrollText } from "lucide-react";
import { Timeline as TimelineList, type TimelineEntry } from "@/components/ui/timeline";

export interface TimelineEvent {
  id: string;
  eventType: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  note?: string | null;
  actorName?: string | null;
  createdAt: Date | string;
}

const ICONS: Record<string, React.ReactNode> = {
  STATUS_CHANGE: <CheckCircle2 />,
  NOTE: <MessageSquare />,
  DOC_REQUEST: <FileText />,
  DOC_UPLOAD: <FileUp />,
  DOC_REVIEW: <ClipboardCheck />,
  INSPECTION_SCHEDULED: <ClipboardCheck />,
  INSPECTION_COMPLETED: <ClipboardCheck />,
  LICENSE_ISSUED: <ScrollText />,
  EXTERNAL_CHECK: <Flame />,
};

const TONES: Record<string, TimelineEntry["tone"]> = {
  STATUS_CHANGE: "brand",
  DOC_REQUEST: "warn",
  DOC_UPLOAD: "info",
  DOC_REVIEW: "info",
  INSPECTION_SCHEDULED: "info",
  INSPECTION_COMPLETED: "info",
  LICENSE_ISSUED: "success",
  EXTERNAL_CHECK: "info",
};

/** Case activity feed for an application. */
export function Timeline({ events }: { events: TimelineEvent[] }) {
  if (!events.length) {
    return <p className="text-sm text-muted">No activity yet.</p>;
  }
  return (
    <TimelineList
      items={events.map((e) => ({
        id: e.id,
        title: describe(e),
        time: fmtDateTime(e.createdAt),
        description: e.note || undefined,
        actor: e.actorName ? `by ${e.actorName}` : undefined,
        icon: ICONS[e.eventType],
        tone: TONES[e.eventType] ?? "neutral",
      }))}
    />
  );
}

function describe(e: TimelineEvent): React.ReactNode {
  switch (e.eventType) {
    case "STATUS_CHANGE":
      return (
        <span className="inline-flex flex-wrap items-center gap-x-1.5">
          <span className="text-muted">{e.fromStatus ? humanStatus(e.fromStatus) : "Started"}</span>
          <ArrowRight className="h-3.5 w-3.5 text-ink-400" aria-label="changed to" />
          <span>{e.toStatus ? humanStatus(e.toStatus) : "—"}</span>
        </span>
      );
    case "DOC_REQUEST":
      return "Documents requested";
    case "DOC_UPLOAD":
      return "Document uploaded";
    case "DOC_REVIEW":
      return "Document reviewed";
    case "NOTE":
      return "Note";
    case "INSPECTION_SCHEDULED":
      return "Assessment scheduled";
    case "INSPECTION_COMPLETED":
      return "Assessment completed";
    case "LICENSE_ISSUED":
      return "Licence issued";
    case "EXTERNAL_CHECK":
      return "External check recorded";
    case "APPLICATION_SUBMITTED":
      return "Requested";
    case "BIOMETRICS_CAPTURED":
      return "Fingerprints taken";
    case "DETERMINATION_ISSUED":
      return "Result issued";
    case "UNSATISFACTORY_ISSUED":
      return "Not cleared";
    default:
      return humanStatus(e.eventType);
  }
}
