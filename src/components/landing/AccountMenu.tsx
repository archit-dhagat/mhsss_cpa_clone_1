"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowLeftRight, ChevronDown, LayoutDashboard, LogOut } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PublicAccount } from "@/lib/roles";

/** Sign-out target: back to the public home page, now signed out. */
export const SIGN_OUT_ACTION = "/api/auth/logout?to=%2F";

export function AccountInitials({ initials, className = "" }: { initials: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-800 ring-1 ring-brand-200 ${className}`}
    >
      {initials}
    </span>
  );
}

/**
 * Signed-in slot of the public header. `account` holds display fields only
 * (built on the server from the verified session). Sign-out is a same-origin
 * POST form, submitted from the menu item.
 */
export function AccountMenu({ account }: { account: PublicAccount }) {
  const signOutRef = useRef<HTMLFormElement>(null);
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={`Account menu for ${account.firstName}, ${account.roleLabel}`}
          className="group flex h-12 shrink-0 items-center gap-2 rounded-full py-1 pl-1.5 pr-1.5 text-left transition-colors hover:bg-brand-50 data-[state=open]:bg-brand-50 sm:pr-3"
        >
          <AccountInitials initials={account.initials} />
          <span className="hidden max-w-[8rem] truncate text-base font-semibold text-foreground sm:inline">
            {account.firstName}
          </span>
          <ChevronDown
            className="hidden h-4 w-4 text-muted transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none sm:block"
            aria-hidden="true"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="px-3 py-2.5">
            <p className="truncate text-base font-semibold">{account.firstName}</p>
            <p className="text-sm text-muted">{account.roleLabel}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={account.homeHref} className="cursor-pointer">
              <LayoutDashboard aria-hidden="true" />
              Go to my dashboard
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/login?switch=1" className="cursor-pointer">
              <ArrowLeftRight aria-hidden="true" />
              Switch account
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => signOutRef.current?.requestSubmit()}>
            <LogOut aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <form ref={signOutRef} action={SIGN_OUT_ACTION} method="post" className="hidden" aria-hidden="true" />
    </>
  );
}
