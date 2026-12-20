"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { postJson } from "@/components/staff/ConfirmAction";

interface RunCounts {
  rowsRead: number;
  rowsMatched: number;
  rowsUnmatched: number;
  promoted: number;
}

interface LineError {
  line: number;
  field?: string;
  message: string;
}

function ResultLine({ r }: { r: RunCounts }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-md border border-success-200 bg-success-50 px-3 py-2.5 text-base text-success-700">
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <span>
        <span className="tabular">{r.rowsRead}</span> rows · <span className="tabular">{r.rowsMatched}</span> matched ·{" "}
        <span className="tabular">{r.rowsUnmatched}</span> unmatched
        {r.promoted > 0 && (
          <>
            {" "}
            · <span className="tabular">{r.promoted}</span> joined
          </>
        )}
      </span>
    </p>
  );
}

function ErrorLine({ text }: { text: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 text-base text-danger-700">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}

/** "Sync now": reads progress from the provider. Disabled when progress only comes by CSV. */
export function SyncNow({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<RunCounts | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    setResult(null);
    const r = await postJson("/api/admin/training/sync");
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      router.refresh();
      return;
    }
    setResult(r.data as RunCounts);
    toast.success("Sync complete");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <Button onClick={run} loading={busy} disabled={disabled} data-testid="sync-now">
        <RefreshCw aria-hidden="true" />
        Sync now
      </Button>
      {result && <ResultLine r={result} />}
      {error && <ErrorLine text={error} />}
    </div>
  );
}

const MAX_BYTES = 2_000_000;

/** Upload Coursera's enrolment report export (CSV). */
export function ImportReport() {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<RunCounts | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [lineErrors, setLineErrors] = React.useState<LineError[]>([]);
  const [errorCount, setErrorCount] = React.useState(0);

  async function submit() {
    if (!file) return;
    setError(null);
    setResult(null);
    setLineErrors([]);
    if (file.size > MAX_BYTES) {
      setError("The file is too large (2 MB at most).");
      return;
    }
    setBusy(true);
    let csv: string;
    try {
      csv = await file.text();
    } catch {
      setBusy(false);
      setError("Could not read the file.");
      return;
    }
    try {
      const res = await fetch("/api/admin/training/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv, fileName: file.name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : `Import failed (${res.status})`);
        if (Array.isArray(data?.errors)) {
          setLineErrors(data.errors as LineError[]);
          setErrorCount(typeof data.errorCount === "number" ? data.errorCount : data.errors.length);
        }
        return;
      }
      setResult(data as RunCounts);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      toast.success("Report imported");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="coursera-report">
          Coursera report (CSV)
        </label>
        <input
          id="coursera-report"
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setError(null);
            setLineErrors([]);
            setResult(null);
          }}
          className="block min-h-[2.75rem] w-full min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 py-2 text-base file:mr-3 file:rounded file:border-0 file:bg-ink-100 file:px-3 file:py-1 file:text-base file:font-medium file:text-foreground sm:w-auto"
          data-testid="import-file"
        />
        <Button variant="secondary" onClick={submit} loading={busy} disabled={!file} data-testid="import-submit">
          <Upload aria-hidden="true" />
          Import
        </Button>
      </div>
      {result && <ResultLine r={result} />}
      {error && <ErrorLine text={error} />}
      {lineErrors.length > 0 && (
        <ul className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-line bg-ink-50 px-3 py-2 text-base" aria-label="Errors by line">
          {lineErrors.map((e, i) => (
            <li key={i}>
              <span className="tabular font-medium">Line {e.line}</span>
              {e.field && <span className="text-muted"> · {e.field}</span>}: {e.message}
            </li>
          ))}
          {errorCount > lineErrors.length && <li className="text-muted">+{errorCount - lineErrors.length} more</li>}
        </ul>
      )}
    </div>
  );
}
