"use client";

/*
 * DEMO HELPER: "Fill with sample data" puts fictional answers (src/lib/demo-samples.ts)
 * into the empty fields of the current wizard step, through the step's own setters.
 * It never overwrites an answer and never submits. Turned on and off by DEMO_HELPERS
 * in src/lib/demo.ts.
 */

import * as React from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEMO_HELPERS } from "@/lib/demo";
import { cn } from "@/lib/cn";

export function DemoSampleDataButton({
  onFill,
  className,
}: {
  /**
   * Fills the empty fields. Returns the id of the first field it filled (focus moves there),
   * true when it filled something with no field to focus, or null when nothing was empty.
   */
  onFill: () => string | true | null;
  className?: string;
}) {
  const [message, setMessage] = React.useState("");
  const [focusId, setFocusId] = React.useState<string | null>(null);

  // Runs after the wizard has re-rendered with the new values.
  React.useEffect(() => {
    if (!focusId) return;
    document.getElementById(focusId)?.focus();
    setFocusId(null);
  }, [focusId]);

  if (!DEMO_HELPERS) return null;

  function run() {
    const first = onFill();
    setMessage("");
    // A fresh message each click, so screen readers announce it again.
    window.setTimeout(() => setMessage(first === null ? "Every field already has an answer" : "Sample data added"), 50);
    if (typeof first === "string") setFocusId(first);
  }

  return (
    <span className={cn("inline-flex flex-col items-start sm:items-end", className)}>
      <Button type="button" variant="secondary" size="sm" onClick={run} aria-label="Fill this step with sample data">
        <FlaskConical aria-hidden="true" />
        Fill with sample data
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {message}
      </span>
    </span>
  );
}
