"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { clampStep, type DraftKind } from "@/lib/drafts";

/*
 * Saved draft for one application wizard. The draft lives on the server
 * (/api/drafts/<kind>), private to the signed-in user, so leaving the page,
 * browser Back or a refresh never loses the answers.
 *
 * - On mount it fetches the draft (no-store, so Back never shows stale props)
 *   and hands it to onRestore. Until then `ready` is false: the wizard keeps
 *   Save and Continue disabled so a fast click cannot overwrite the draft
 *   with blank answers.
 * - saveNow: the "Save draft" button (audited, status text shown).
 * - autosave: silent and debounced (Continue, and edits once a draft exists).
 * - clear: after Submit. discard: "Start again". Both cancel pending saves first.
 */

export type DraftStatus = "idle" | "saving" | "saved" | "error";

export function useWizardDraft<T>({
  kind,
  onRestore,
}: {
  kind: DraftKind;
  /** Rebuild the wizard state from the saved JSON. Return false if it is unusable. */
  onRestore: (step: number, data: unknown) => boolean;
}) {
  const router = useRouter();
  const url = `/api/drafts/${kind.toLowerCase()}`;
  const [ready, setReady] = React.useState(false);
  const [hasDraft, setHasDraft] = React.useState(false);
  const [restoredFrom, setRestoredFrom] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<DraftStatus>("idle");
  const [savedAt, setSavedAt] = React.useState<Date | null>(null);

  const timer = React.useRef<number | null>(null);
  const pending = React.useRef<{ step: number; data: T } | null>(null);
  // Bumped by clear/discard so a request already in flight cannot recreate the draft.
  const generation = React.useRef(0);
  const hasDraftRef = React.useRef(false);
  const restoreRef = React.useRef(onRestore);
  restoreRef.current = onRestore;

  React.useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (live && res.status === 200) {
          const d = (await res.json()) as { step: number; data: unknown; updatedAt: string };
          if (restoreRef.current(clampStep(d.step, kind), d.data)) {
            hasDraftRef.current = true;
            setHasDraft(true);
            setRestoredFrom(d.updatedAt);
          }
        }
      } catch {
        /* no draft or offline: start blank */
      }
      if (live) setReady(true);
    })();
    return () => {
      live = false;
    };
  }, [url, kind]);

  const cancelPending = React.useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
  }, []);

  const put = React.useCallback(
    async (step: number, data: T, explicit: boolean) => {
      const gen = generation.current;
      const res = await fetch(`${url}${explicit ? "?explicit=1" : ""}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step, data }),
      });
      if (gen !== generation.current) return false;
      if (!res.ok) throw new Error(String(res.status));
      const first = !hasDraftRef.current;
      hasDraftRef.current = true;
      setHasDraft(true);
      // Dashboards read drafts on the server: drop the cached pages once the draft first exists.
      if (first) router.refresh();
      return true;
    },
    [url, router]
  );

  const flush = React.useCallback(async () => {
    const p = pending.current;
    timer.current = null;
    pending.current = null;
    if (!p) return;
    try {
      await put(p.step, p.data, false);
    } catch {
      /* silent: the next save tries again */
    }
  }, [put]);

  /** Silent, debounced save. */
  const autosave = React.useCallback(
    (step: number, data: T, delay = 800) => {
      if (!ready) return;
      pending.current = { step, data };
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, delay);
    },
    [ready, flush]
  );

  /** The "Save draft" button. */
  const saveNow = React.useCallback(
    async (step: number, data: T) => {
      if (!ready) return false;
      cancelPending();
      setStatus("saving");
      try {
        const ok = await put(step, data, true);
        if (ok) {
          setSavedAt(new Date());
          setStatus("saved");
          router.refresh();
        }
        return ok;
      } catch {
        setStatus("error");
        return false;
      }
    },
    [ready, cancelPending, put, router]
  );

  const remove = React.useCallback(async () => {
    generation.current += 1;
    cancelPending();
    hasDraftRef.current = false;
    setHasDraft(false);
    setRestoredFrom(null);
    setStatus("idle");
    setSavedAt(null);
    try {
      const res = await fetch(url, { method: "DELETE" });
      router.refresh();
      return res.ok;
    } catch {
      return false;
    }
  }, [url, cancelPending, router]);

  // Save what is pending if the tab is closed or the user follows a link away.
  React.useEffect(() => {
    const onHide = () => {
      const p = pending.current;
      if (!p) return;
      cancelPending();
      void fetch(url, {
        method: "PUT",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: p.step, data: p.data }),
      }).catch(() => undefined);
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      onHide();
    };
  }, [url, cancelPending]);

  return {
    ready,
    hasDraft,
    /** ISO time of the draft restored on arrival, for the banner. */
    restoredFrom,
    status,
    savedAt,
    autosave,
    saveNow,
    /** After a successful Submit. */
    clear: remove,
    /** "Start again". */
    discard: remove,
  };
}
