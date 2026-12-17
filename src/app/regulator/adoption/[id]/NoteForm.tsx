"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

export function NoteForm({ caseId }: { caseId: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!body.trim()) return setError("Write a note first");
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/adoption/applications/${caseId}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    }).catch(() => null);
    setBusy(false);
    if (!res || !res.ok) {
      const data = res ? await res.json().catch(() => ({})) : {};
      return setError(data.error ?? "Could not save the note. Try again.");
    }
    setBody("");
    toast.success("Note added");
    router.refresh();
  }

  return (
    <div>
      <label htmlFor="case-note" className="sr-only">New note</label>
      <Textarea
        id="case-note"
        rows={3}
        aria-required="true"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? "case-note-error" : undefined}
      />
      {error && (
        <p id="case-note-error" role="alert" className="mt-1.5 text-[0.9375rem] font-medium text-danger-700">{error}</p>
      )}
      <Button variant="secondary" className="mt-3 w-full sm:w-auto" loading={busy} onClick={save}>
        <MessageSquarePlus aria-hidden="true" />
        Add note
      </Button>
    </div>
  );
}
