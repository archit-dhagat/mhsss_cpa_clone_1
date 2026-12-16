import { fmtDateTime } from "@/lib/format";
import { CheckCircle2, Circle, FileText, MessageSquare, ClipboardCheck, AlertCircle } from "lucide-react";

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
  STATUS_CHANGE: <CheckCircle2 className="h-4 w-4" />,
  NOTE: <MessageSquare className="h-4 w-4" />,
  DOC_REQUEST: <AlertCircle className="h-4 w-4" />,
  DOC_UPLOAD: <FileText className="h-4 w-4" />,
  DOC_REVIEW: <ClipboardCheck className="h-4 w-4" />,
  INSPECTION_SCHEDULED: <ClipboardCheck className="h-4 w-4" />,
  INSPECTION_COMPLETED: <ClipboardCheck className="h-4 w-4" />,
  LICENSE_ISSUED: <CheckCircle2 className="h-4 w-4" />,
};

export function Timeline({ events }: { events: TimelineEvent[] }) {
  if (!events.length) {
    return <div className="text-sm text-slate-500 italic">No activity yet.</div>;
  }
  return (
    <ol className="relative border-l border-slate-200 ml-3 space-y-4">
      {events.map((e) => (
        <li key={e.id} className="ml-4">
          <span className="absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full bg-white border-2 border-navy-700 text-navy-700">
            {ICONS[e.eventType] ?? <Circle className="h-2 w-2 fill-navy-700" />}
          </span>
          <div className="text-xs text-slate-500">{fmtDateTime(e.createdAt)}</div>
          <div className="text-sm font-medium text-slate-800">
            {describe(e)}
          </div>
          {e.note && (
            <div className="mt-1 text-sm text-slate-600 italic border-l-2 border-slate-200 pl-3">
              {e.note}
            </div>
          )}
          {e.actorName && (
            <div className="text-xs text-slate-500 mt-0.5">by {e.actorName}</div>
          )}
        </li>
      ))}
    </ol>
  );
}

function describe(e: TimelineEvent): string {
  switch (e.eventType) {
    case "STATUS_CHANGE":
      return `Status changed: ${e.fromStatus ?? "—"} → ${e.toStatus ?? "—"}`;
    case "DOC_REQUEST":
      return "Documents requested";
    case "DOC_UPLOAD":
      return "Document uploaded";
    case "DOC_REVIEW":
      return "Document reviewed";
    case "NOTE":
      return "Note";
    case "INSPECTION_SCHEDULED":
      return "Inspection scheduled";
    case "INSPECTION_COMPLETED":
      return "Inspection completed";
    case "LICENSE_ISSUED":
      return "License issued";
    default:
      return e.eventType;
  }
}
