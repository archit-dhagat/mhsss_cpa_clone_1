"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Upload, FileText, AlertCircle, Trash2 } from "lucide-react";
import { DOC_GROUPS, DOCUMENT_KINDS, requiredDocs, type LicenseType } from "@/lib/documents";
import { GenericBadge } from "./StatusBadge";
import { ViewDocumentButton } from "./ui/ViewDocumentButton";
import { DemoUploadButton } from "./ui/DemoUploadButton";
import { AcceptedTip, TipLabel } from "./ui/InfoTip";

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
            <h3 className="mb-2 text-2xs font-semibold uppercase tracking-[0.08em] text-muted">
              {group}
            </h3>
            <div className="card overflow-hidden">
              <ul className="divide-y divide-line">
                {items.map((doc) => {
                  const uploads = byKind.get(doc.code) ?? [];
                  const isRequired = requiredCodes.has(doc.code);
                  const hasAccepted = uploads.some((u) => u.status === "ACCEPTED");
                  const hasPending = uploads.some((u) => u.status === "PENDING");
                  const hasRejected = uploads.some((u) => u.status === "REJECTED");

                  return (
                    <li key={doc.code} className="px-4 py-4 sm:px-5">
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
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-medium text-foreground">
                              <TipLabel text={doc.label} tip={<AcceptedTip name={doc.label} accepted={doc.accepted} className="-my-1 ml-0.5" />} />
                            </span>
                            {isRequired ? (
                              <GenericBadge tone="warn">Required</GenericBadge>
                            ) : (
                              <GenericBadge tone="neutral">Optional</GenericBadge>
                            )}
                          </div>
                          {uploads.length > 0 && (
                            <ul className="mt-2.5 space-y-1.5">
                              {uploads.map((u) => (
                                <li
                                  key={u.id}
                                  className="flex items-center gap-2 rounded-md border border-line bg-ink-50 px-3 py-1.5 text-sm"
                                >
                                  <FileText className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink-700">
                                    {u.fileName}
                                  </span>
                                  <DocReviewBadge status={u.status} />
                                  <ViewDocumentButton
                                    name={`${doc.label}: ${u.fileName}`}
                                    variant="ghost"
                                    className="min-h-0 h-7 px-2 text-sm text-brand-700"
                                  />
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
                            <div className="mt-2.5 rounded-md border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
                              <strong>Reviewer note:</strong>{" "}
                              {uploads.find((u) => u.status === "REJECTED")?.reviewerNote}
                            </div>
                          )}
                        </div>
                        {!readOnly && (
                          <UploadBtn applicationId={applicationId} kind={doc.code} label={doc.label} />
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

function UploadBtn({ applicationId, kind, label }: { applicationId: string; kind: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  // Demo: only the file name and size are sent; the file itself is not uploaded.
  async function upload(f: File) {
    setBusy(true);
    try {
      await fetch(`/api/applications/${applicationId}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          fileName: f.name,
          sizeBytes: f.size,
        }),
      });
    } finally {
      setBusy(false);
    }
    router.refresh();
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
    {/* Demo helper: see DEMO_HELPERS in src/lib/demo.ts. */}
    <DemoUploadButton field={kind} label={label} onFile={upload} disabled={busy} />
    <label
      className={`btn-outline shrink-0 cursor-pointer !px-3 focus-within:ring-2 focus-within:ring-focus focus-within:ring-offset-2 ${
        busy ? "opacity-60" : ""
      }`}
    >
      <Upload className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{busy ? "Uploading…" : "Upload"}</span>
      <input
        type="file"
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
          e.target.value = "";
        }}
      />
    </label>
    </div>
  );
}

function DeleteBtn({ docId, onDeleted }: { docId: string; onDeleted: () => void }) {
  return (
    <button
      type="button"
      title="Remove"
      aria-label="Remove document"
      onClick={async () => {
        await fetch(`/api/documents/${docId}`, { method: "DELETE" });
        onDeleted();
      }}
      className="tap-target -mr-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-ink-400 transition-colors hover:bg-danger-50 hover:text-danger-600"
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
    accepted: { bg: "bg-success-50 text-success-700 ring-success-200", icon: <Check className="h-4 w-4" /> },
    rejected: { bg: "bg-danger-50 text-danger-700 ring-danger-200", icon: <AlertCircle className="h-4 w-4" /> },
    // Uploaded, awaiting the CPA's review: nothing more for the provider to do, so not amber.
    pending: { bg: "bg-info-50 text-info-700 ring-info-200", icon: <Check className="h-4 w-4" /> },
    missing: { bg: "bg-ink-100 text-ink-500 ring-ink-200", icon: <FileText className="h-4 w-4" /> },
    optional: { bg: "bg-ink-50 text-ink-400 ring-ink-200", icon: <FileText className="h-4 w-4" /> },
  }[state];
  return (
    <div
      aria-hidden="true"
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${cfg.bg}`}
    >
      {cfg.icon}
    </div>
  );
}

function DocReviewBadge({ status }: { status: string }) {
  if (status === "ACCEPTED") return <GenericBadge tone="success">Accepted</GenericBadge>;
  if (status === "REJECTED") return <GenericBadge tone="danger">Rejected</GenericBadge>;
  return <GenericBadge tone="info">Awaiting review</GenericBadge>;
}
