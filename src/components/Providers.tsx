"use client";

import { ThemeProvider } from "next-themes";
import { BrandProvider } from "@/components/brand/BrandProvider";
import type { BrandAssets } from "@/components/brand/brand";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

/**
 * App-wide client providers: theme (class strategy, follows the device by
 * default), brand artwork, tooltips and toasts.
 */
export function Providers({ brand, children }: { brand: BrandAssets; children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange storageKey="cp-theme">
      <BrandProvider assets={brand}>
        <TooltipProvider delayDuration={250} skipDelayDuration={150}>
          {children}
          <Toaster />
        </TooltipProvider>
      </BrandProvider>
    </ThemeProvider>
  );
}
