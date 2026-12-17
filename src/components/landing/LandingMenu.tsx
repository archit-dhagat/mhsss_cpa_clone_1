"use client";

import * as React from "react";
import Link from "next/link";
import { LayoutDashboard, LogOut, Menu as MenuIcon } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import type { PublicAccount } from "@/lib/roles";
import { AccountInitials, SIGN_OUT_ACTION } from "./AccountMenu";

const MENU_LINK =
  "flex min-h-[3rem] items-center rounded-md px-4 text-lg font-medium text-foreground transition-colors hover:bg-brand-50 hover:text-brand-800";

type MenuLink = { href: string; label: string };

/** Small-screen menu (below 1024px): the header links, then the agency pages, in a right-hand sheet. */
export function LandingMenu({
  links,
  agencyLinks = [],
  account = null,
}: {
  links: ReadonlyArray<MenuLink>;
  agencyLinks?: ReadonlyArray<MenuLink>;
  /** Display-safe details of the signed-in visitor, or null when signed out. */
  account?: PublicAccount | null;
}) {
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
          {account && (
            <div className="mb-3 border-b border-line px-1 pb-3">
              <div className="flex items-center gap-3 px-3 py-2">
                <AccountInitials initials={account.initials} />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold">{account.firstName}</p>
                  <p className="text-sm text-muted">{account.roleLabel}</p>
                </div>
              </div>
              <Link href={account.homeHref} onClick={() => setOpen(false)} className={`${MENU_LINK} gap-3`}>
                <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                Go to my dashboard
              </Link>
              <form action={SIGN_OUT_ACTION} method="post">
                <button type="submit" className={`${MENU_LINK} w-full gap-3 text-left`}>
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                  Sign out
                </button>
              </form>
            </div>
          )}
          <nav aria-label="Main (menu)" className="flex flex-col gap-1">
            {links.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={MENU_LINK}>
                {link.label}
              </Link>
            ))}
            {agencyLinks.length > 0 && (
              <>
                <h2 className="mt-3 border-t border-line px-4 pb-1 pt-4 font-sans text-sm font-semibold uppercase tracking-[0.06em] text-muted">
                  About
                </h2>
                {agencyLinks.map((link) => (
                  <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={MENU_LINK}>
                    {link.label}
                  </Link>
                ))}
              </>
            )}
          </nav>
        </SheetBody>
        <div className="flex items-center justify-end border-t border-line px-4 py-3">
          <ThemeToggle />
        </div>
      </SheetContent>
    </Sheet>
  );
}
