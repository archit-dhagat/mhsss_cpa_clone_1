"use client";

import { useEffect, useState } from "react";
import { PageLoader } from "./PageLoader";

/**
 * Sign-out is a plain form POST (no client navigation), so loading.tsx never
 * shows for it. This listens for any sign-out form being submitted and covers
 * the page with the same loader until the browser moves on.
 */
export function SignOutLoader() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    function onSubmit(e: SubmitEvent) {
      const form = e.target as HTMLFormElement | null;
      if (form?.action?.includes("/api/auth/logout") && !e.defaultPrevented) setShow(true);
    }
    // Coming back with the browser's Back button can restore this page from cache.
    function onShow() {
      setShow(false);
    }
    document.addEventListener("submit", onSubmit);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  if (!show) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background animate-fade-in">
      <PageLoader label="Signing you out…" />
    </div>
  );
}
