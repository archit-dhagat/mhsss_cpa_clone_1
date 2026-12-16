"use client";

import * as React from "react";
import Link from "next/link";
import { Menu as MenuIcon } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/** Small-screen menu (below 1024px): the header links in a right-hand sheet. */
export function LandingMenu({ links }: { links: ReadonlyArray<{ href: string; label: string }> }) {
  const [open, setOpen] = React.useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex h-12 min-w-[3rem] shrink-0 items-center justify-center gap-2 rounded-md px-3 text-base font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 data-[state=open]:bg-brand-50 lg:hidden">
        <MenuIcon className="h-5 w-5" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Menu</span>
      </SheetTrigger>
      <SheetContent side="right" className="lg:hidden" aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle asChild>
            <div>
              <BrandMark variant="product" size="sm" />
            </div>
          </SheetTitle>
        </SheetHeader>
        <SheetBody className="px-3">
          <nav aria-label="Main (menu)" className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[3rem] items-center rounded-md px-4 text-lg font-medium text-foreground transition-colors hover:bg-brand-50 hover:text-brand-800"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </SheetBody>
        <div className="flex items-center justify-end border-t border-line px-4 py-3">
          <ThemeToggle />
        </div>
      </SheetContent>
    </Sheet>
  );
}
