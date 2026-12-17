"use client";

/*
 * DEMO HELPERS: buttons that put the sample PDF into a file field, so a demo
 * can move through the upload steps without real files to hand. They feed the
 * file through the same handler a user-picked file uses. Turned on and off by
 * DEMO_HELPERS in src/lib/demo.ts.
 */

import * as React from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAMPLE_DOCUMENT_URL } from "@/components/ui/ViewDocumentButton";
import { DEMO_HELPERS } from "@/lib/demo";
import { cn } from "@/lib/cn";

let sampleBlob: Promise<Blob> | null = null;

/** "Photo ID" / "PHOTO_ID" -> "photo_id-sample.pdf". */
export function sampleFileName(field: string): string {
  const base = field
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  return `${base || "document"}-sample.pdf`;
}

/** Fetches the sample PDF (once per page) and returns it as a File named after the field. */
export async function loadSampleFile(field: string): Promise<File> {
  if (!sampleBlob) {
    sampleBlob = fetch(SAMPLE_DOCUMENT_URL).then((r) => {
      if (!r.ok) throw new Error(`Sample file request failed (${r.status})`);
      return r.blob();
    });
    sampleBlob.catch(() => {
      sampleBlob = null;
    });
  }
  const blob = await sampleBlob;
  return new File([blob], sampleFileName(field), { type: "application/pdf" });
}

const ERROR_TEXT = "The sample file could not be loaded. Try again.";

/** Puts the sample PDF into one file field via `onFile`, the field's own file handler. */
export function DemoUploadButton({
  field,
  label,
  onFile,
  disabled,
  className,
}: {
  /** Used for the file name, e.g. a document code. */
  field: string;
  /** Field name for the accessible label. */
  label: string;
  onFile: (file: File) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
}) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);
  if (!DEMO_HELPERS) return null;

  async function run() {
    setBusy(true);
    setError(false);
    try {
      await onFile(await loadSampleFile(field));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className={cn("inline-flex flex-col", className)}>
      <Button
        type="button"
        variant="ghost"
        onClick={run}
        loading={busy}
        disabled={disabled || busy}
        aria-label={`Upload the sample PDF for ${label}`}
        className="w-full text-brand-700 sm:w-auto"
      >
        {!busy && <FlaskConical aria-hidden="true" />}
        Use sample file
      </Button>
      {error && (
        <span role="alert" className="mt-1 text-sm font-medium text-danger-700">
          {ERROR_TEXT}
        </span>
      )}
    </span>
  );
}

/** Fills every empty file field on a step with the sample PDF. `fillAll` gets the loader and does the per-field calls. */
export function DemoFillAllButton({
  fillAll,
  disabled,
  className,
}: {
  fillAll: (load: (field: string) => Promise<File>) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
}) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);
  if (!DEMO_HELPERS) return null;

  async function run() {
    setBusy(true);
    setError(false);
    try {
      await fillAll(loadSampleFile);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className={cn("inline-flex flex-col items-start sm:items-end", className)}>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={run}
        loading={busy}
        disabled={disabled || busy}
        aria-label="Upload the sample PDF for every empty document field"
      >
        {!busy && <FlaskConical aria-hidden="true" />}
        Use sample files for all
      </Button>
      {error && (
        <span role="alert" className="mt-1 text-sm font-medium text-danger-700">
          {ERROR_TEXT}
        </span>
      )}
    </span>
  );
}
