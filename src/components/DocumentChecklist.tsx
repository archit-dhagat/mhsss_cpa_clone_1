"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Upload, FileText, AlertCircle, Trash2 } from "lucide-react";
import { DOC_GROUPS, DOCUMENT_KINDS, requiredDocs, type LicenseType } from "@/lib/documents";
import { GenericBadge } from "./StatusBadge";

interface UploadedDoc {
  id: string;
  kind: string;
  fileName: string;
  status: string; // "PENDING" | "ACCEPTED" | "REJECTED" — kept as string to match Prisma scalar
  reviewerNote?: string | null;
  uploadedAt: Date | string;
}

export function DocumentChecklist({
  applicationId,
  licenseType,
  documents,
  readOnly = false,
}: {
  applicationId: string;
  licenseType: LicenseType;
  documents: UploadedDoc[];
  readOnly?: boolean;
}) {
  const router = useRouter();
  const required = requiredDocs(licenseType);
  const requiredCodes = new Set(required.map((d) => d.code));

  // Show all kinds for the type, but mark required vs optional
  const visibleKinds = DOCUMENT_KINDS;

  const byKind = new Map<string, UploadedDoc[]>();
  for (const d of documents) {
    if (!byKind.has(d.kind)) byKind.set(d.kind, []);
    byKind.get(d.kind)!.push(d);
  }

  return (
    <div className="space-y-6">
      {DOC_GROUPS.map((group) => {
        const items = visibleKinds.filter((k) => k.group === group);
        if (items.length === 0) return null;
        return (
          <section key={group}>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
              {group}
            </h3>
            <div className="card overflow-hidden">
              <ul className="divide-y divide-slate-100">
                {items.map((doc) => {
                  const uploads = byKind.get(doc.code) ?? [];
                  const isRequired = requiredCodes.has(doc.code);
                  const hasAccepted = uploads.some((u) => u.status === "ACCEPTED");
                  const hasPending = uploads.some((u) => u.status === "PENDING");
                  const hasRejected = uploads.some((u) => u.status === "REJECTED");

                  return (
                    <li key={doc.code} className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <DocStatusIcon
                          state={
                            hasAccepted
                              ? "accepted"
                              : hasRejected
                              ? "rejected"
                              : hasPending
                              ? "pending"
                              : isRequired
                              ? "missing"
                              : "optional"
                          }
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">{doc.label}</span>
                            {isRequired ? (
                              <GenericBadge tone="warn">Required</GenericBadge>
                            ) : (
                              <GenericBadge tone="neutral">Optional</GenericBadge>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 mt-0.5">{doc.description}</p>
                          {uploads.length > 0 && (
                            <ul className="mt-2 space-y-1">
                              {uploads.map((u) => (
                                <li
                                  key={u.id}
                                  className="flex items-center gap-2 text-sm bg-slate-50 rounded px-3 py-1.5"
                                >
                                  <FileText className="h-4 w-4 text-slate-500" />
                                  <span className="font-mono text-xs text-slate-700 flex-1 truncate">
                                    {u.fileName}
                                  </span>
                                  <DocReviewBadge status={u.status} />
                                  {!readOnly && (
                                    <DeleteBtn
                                      docId={u.id}
                                      onDeleted={() => router.refresh()}
                                    />
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                          {uploads.some((u) => u.status === "REJECTED" && u.reviewerNote) && (
                            <div className="mt-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                              <strong>Reviewer note:</strong>{" "}
                              {uploads.find((u) => u.status === "REJECTED")?.reviewerNote}
                            </div>
                          )}
                        </div>
                        {!readOnly && (
                          <UploadBtn applicationId={applicationId} kind={doc.code} />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function UploadBtn({ applicationId, kind }: { applicationId: string; kind: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <label className={`btn-outline cursor-pointer ${busy ? "opacity-60" : ""}`}>
      <Upload className="h-4 w-4" />
      {busy ? "Uploading…" : "Upload"}
      <input
        type="file"
        className="hidden"
        disabled={busy}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          await fetch(`/api/applications/${applicationId}/documents`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kind,
              fileName: f.name,
              sizeBytes: f.size,
            }),
          });
          setBusy(false);
          router.refresh();
        }}
      />
    </label>
  );
}

function DeleteBtn({ docId, onDeleted }: { docId: string; onDeleted: () => void }) {
  return (
    <button
      type="button"
      title="Remove"
      onClick={async () => {
        await fetch(`/api/documents/${docId}`, { method: "DELETE" });
        onDeleted();
      }}
      className="text-slate-400 hover:text-red-600"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

function DocStatusIcon({
  state,
}: {
  state: "accepted" | "rejected" | "pending" | "missing" | "optional";
}) {
  const cfg = {
    accepted: { bg: "bg-emerald-100 text-emerald-700", icon: <Check className="h-4 w-4" /> },
    rejected: { bg: "bg-red-100 text-red-700", icon: <AlertCircle className="h-4 w-4" /> },
    pending: { bg: "bg-amber-100 text-amber-700", icon: <FileText className="h-4 w-4" /> },
    missing: { bg: "bg-slate-100 text-slate-500", icon: <FileText className="h-4 w-4" /> },
    optional: { bg: "bg-slate-100 text-slate-400", icon: <FileText className="h-4 w-4" /> },
  }[state];
  return (
    <div
      className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 ${cfg.bg}`}
    >
      {cfg.icon}
    </div>
  );
}

function DocReviewBadge({ status }: { status: string }) {
  if (status === "ACCEPTED") return <GenericBadge tone="success">Accepted</GenericBadge>;
  if (status === "REJECTED") return <GenericBadge tone="danger">Rejected</GenericBadge>;
  return <GenericBadge tone="warn">Pending</GenericBadge>;
}
