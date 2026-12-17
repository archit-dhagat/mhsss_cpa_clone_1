"use client";

import { Printer } from "lucide-react";
import { cn } from "@/lib/cn";

/** Prints the page; on the safe day care checklist the print stylesheet shows the A4 brochure. */
export function PrintChecklistButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={cn("btn-outline h-12 w-full px-6 print:hidden sm:w-auto", className)}>
      <Printer className="h-5 w-5" aria-hidden="true" />
      Print checklist
    </button>
  );
}
