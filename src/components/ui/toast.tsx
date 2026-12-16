"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

/** Mounted once in the root layout. Call `toast()` from any client component. */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      closeButton
      gap={10}
      offset={20}
      toastOptions={{
        classNames: {
          toast: "!rounded-lg !border !border-line !bg-raised !text-foreground !shadow-overlay !font-sans !text-sm",
          title: "!font-medium",
          description: "!text-muted",
          actionButton: "!bg-primary !text-primary-fg !rounded-md",
          cancelButton: "!bg-ink-100 !text-foreground !rounded-md",
          closeButton: "!border-line !bg-raised !text-muted",
        },
      }}
    />
  );
}

export { toast };
