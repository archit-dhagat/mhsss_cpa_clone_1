"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, FileText } from "lucide-react";
import { findDoc, type LicenseType } from "@/lib/documents";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtRelative } from "@/lib/format";

interface Doc {
  id: string;
  kind: string;
  fileName: string;
  status: string;
  reviewerNote: string | null;
  uploadedAt: Date | string;
}

export function DocumentReviewList({
  applicationId,
  licenseType,
  documents,
}: {
  applicationId: string;
  licenseType: LicenseType;
  documents: Doc[];
}) {
  if (documents.length === 0) {
    return (
      <div className="card card-body text-sm text-slate-500 italic">
        No documents uploaded yet.
      </div>
    );
  }
  return (
    <div className="card overflow-hidden">
      <ul className="divide-y divide-slate-100">
        {documents.map((d) => (
          <DocRow key={d.id} doc={d} />
        ))}
      </ul>
    </div>
  );
}

function DocRow({ doc }: { doc: Doc }) {
  const router = useRouter();
  const meta = findDoc(doc.kind);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(doc.reviewerNote ?? "");
  const [showReject, setShowReject] = useState(false);

  async function review(status: "ACCEPTED" | "REJECTED") {
    setBusy(true);
    await fetch(`/api/documents/${doc.id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, reviewerNote: status === "REJECTED" ? note : null }),
    });
    setShowReject(false);
    setBusy(false);
    router.refresh();
  }

  return (
    <li className="px-5 py-4">
      <div className="flex items-start gap-3">
        <FileText className="h-5 w-5 text-slate-400 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-slate-800">
              {meta?.label ?? doc.kind}
            </span>
            {doc.status === "ACCEPTED" && <GenericBadge tone="success">Accepted</GenericBadge>}
            {doc.status === "REJECTED" && <GenericBadge tone="danger">Rejected</GenericBadge>}
            {doc.status === "PENDING" && <GenericBadge tone="warn">Pending review</GenericBadge>}
          </div>
          <div className="text-sm text-slate-600 mt-0.5 font-mono truncate">{doc.fileName}</div>
          <div className="text-xs text-slate-500 mt-0.5">
            Uploaded {fmtRelative(doc.uploadedAt)}
          </div>
          {doc.reviewerNote && (
            <div className="mt-2 text-sm bg-slate-50 border border-slate-200 rounded px-3 py-2">
              <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                Reviewer note
              </span>
              <div className="mt-0.5 text-slate-700">{doc.reviewerNote}</div>
            </div>
          )}
          {showReject && (
            <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 space-y-2">
              <textarea
                className="input"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tell the applicant what's wrong..."
              />
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowReject(false)} className="btn-ghost">
                  Cancel
                </button>
                <button
                  onClick={() => review("REJECTED")}
                  disabled={busy || !note.trim()}
                  className="btn-danger"
                >
                  Reject
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0">
          {doc.status !== "ACCEPTED" && (
            <button
              onClick={() => review("ACCEPTED")}
              disabled={busy}
              className="btn-outline"
              title="Accept document"
            >
              <Check className="h-4 w-4 text-emerald-600" />
            </button>
          )}
          {doc.status !== "REJECTED" && !showReject && (
            <button
              onClick={() => setShowReject(true)}
              disabled={busy}
              className="btn-outline"
              title="Reject document"
            >
              <X className="h-4 w-4 text-red-600" />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
