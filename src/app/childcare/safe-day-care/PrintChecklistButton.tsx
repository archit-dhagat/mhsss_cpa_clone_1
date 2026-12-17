"use client";

import { Printer } from "lucide-react";

export function PrintChecklistButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-outline h-12 w-full px-6 print:hidden sm:w-auto">
      <Printer className="h-5 w-5" aria-hidden="true" />
      Print checklist
    </button>
  );
}
