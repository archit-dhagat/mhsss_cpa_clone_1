"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, FileText } from "lucide-react";
import { findDoc } from "@/lib/documents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ConfirmAction, postJson } from "@/components/staff/ConfirmAction";
import { fmtDate } from "@/lib/format";
import { ViewDocumentButton } from "@/components/ui/ViewDocumentButton";
import { AcceptedTip } from "@/components/ui/InfoTip";

interface Doc {
  id: string;
  kind: string;
  fileName: string;
  status: string;
  reviewerNote: string | null;
  uploadedAt: Date | string;
}

export function DocumentReviewList({ documents, canReview }: { documents: Doc[]; canReview: boolean }) {
  if (documents.length === 0) {
    return <p className="px-5 py-6 text-base text-muted sm:px-6">No documents uploaded yet.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {documents.map((d) => (
        <DocRow key={d.id} doc={d} canReview={canReview} />
      ))}
    </ul>
  );
}

function DocRow({ doc, canReview }: { doc: Doc; canReview: boolean }) {
  const router = useRouter();
  const meta = findDoc(doc.kind);
  const name = meta?.label ?? doc.kind;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function accept() {
    setBusy(true);
    const r = await postJson(`/api/documents/${doc.id}/review`, { status: "ACCEPTED", reviewerNote: null });
    setBusy(false);
    if (!r.ok) {
      toast.error(r.error);
      return;
    }
    toast.success(`${name} accepted`);
    router.refresh();
  }

  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:px-6">
      <FileText className="hidden h-5 w-5 shrink-0 text-ink-400 sm:mt-1 sm:block" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-0.5">
            <span className="text-base font-semibold text-foreground">{name}</span>
            {meta && <AcceptedTip name={name} accepted={meta.accepted} className="-my-1" />}
          </span>
          {doc.status === "ACCEPTED" && <Badge tone="success" dot>Accepted</Badge>}
          {doc.status === "REJECTED" && <Badge tone="danger" dot>Returned</Badge>}
          {doc.status === "PENDING" && <Badge tone="warn" dot>To review</Badge>}
        </div>
        <p className="mt-0.5 truncate text-sm text-muted">
          {doc.fileName} · {fmtDate(doc.uploadedAt)}
        </p>
        {doc.reviewerNote && (
          <p className="mt-2 rounded-md border border-line bg-ink-50 px-3 py-2 text-[0.9375rem] text-ink-700">{doc.reviewerNote}</p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <ViewDocumentButton name={name} />
        {canReview && (
          <>
          {doc.status !== "ACCEPTED" && (
            <Button variant="secondary" size="sm" onClick={accept} loading={busy} aria-label={`Accept ${name}`}>
              <Check className="text-success-700" aria-hidden="true" /> Accept
            </Button>
          )}
          {doc.status !== "REJECTED" && (
            <ConfirmAction
              label="Return"
              icon={<X className="text-danger-700" aria-hidden="true" />}
              variant="secondary"
              size="sm"
              title={`Return ${name}`}
              confirmLabel="Return document"
              canConfirm={note.trim().length > 1}
              successMessage={`${name} returned to the provider`}
              onConfirm={() => postJson(`/api/documents/${doc.id}/review`, { status: "REJECTED", reviewerNote: note.trim() })}
              onOpenChange={(o) => !o && setNote("")}
            >
              <div>
                <Label htmlFor={`note-${doc.id}`} required>
                  Reason
                </Label>
                <Textarea id={`note-${doc.id}`} rows={3} aria-required="true" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </ConfirmAction>
          )}
          </>
        )}
      </div>
    </li>
  );
}
