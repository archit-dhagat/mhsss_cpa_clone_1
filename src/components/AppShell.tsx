"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  LogOut,
  ArrowLeftRight,
  Globe,
  MapPin,
  Menu as MenuIcon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import { useTheme } from "next-themes";
import type { SessionPayload } from "@/lib/session";
import { cn } from "@/lib/cn";
import { BrandMark } from "@/components/brand/BrandMark";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { THEME_OPTIONS, ThemeToggle } from "@/components/ui/theme-toggle";

export interface NavItem {
  href: string;
  label: string;
  icon?: React.ReactNode;
  /** Path prefix that marks this item as current, when wider than href (e.g. "/adoption"). */
  match?: string;
}

export interface NavSection {
  /** Optional small-caps section header. Omit on the first/unsectioned group. */
  label?: string;
  items: NavItem[];
}

export interface ShellNotification {
  id: string;
  title: string;
  time: string;
  unread?: boolean;
  href?: string;
}

export interface AppShellProps {
  session: SessionPayload;
  /** Flat list of nav items (back-compat) or sectioned list. */
  nav: NavItem[] | NavSection[];
  /** Name of the workspace, e.g. "Provider Portal". */
  brandLine: string;
  children: React.ReactNode;
  /** Optional region label shown in the top bar, e.g. "Region 4 · Demerara-Mahaica". */
  region?: string;
  /**
   * Breadcrumb slot. Omit for breadcrumbs derived from the URL, pass a node to
   * replace them, or `false` to hide the bar.
   */
  breadcrumbs?: React.ReactNode | false;
  /** Notifications for the bell; the bell is hidden when omitted. */
  notifications?: ShellNotification[];
}

const ROLE_LABEL: Record<string, string> = {
  APPLICANT: "Provider",
  PARENT: "Parent",
  REGULATOR: "CPA licensing officer",
  INSPECTOR: "Inspector",
  ADMIN: "Administrator",
};

const ROLE_TONE: Record<string, BadgeTone> = {
  APPLICANT: "info",
  PARENT: "gold",
  REGULATOR: "brand",
  INSPECTOR: "warn",
  ADMIN: "neutral",
};

const MASTHEAD_BTN =
  "inline-flex h-12 shrink-0 items-center justify-center rounded-md text-masthead-fg/90 transition-colors hover:bg-masthead-fg/[0.08] hover:text-masthead-fg";

export function AppShell({ session, nav, brandLine, children, region, breadcrumbs, notifications }: AppShellProps) {
  const pathname = usePathname() ?? "";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const sideNavRef = useRef<HTMLElement>(null);
  const signOutRef = useRef<HTMLFormElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Normalise to sectioned nav
  const sections: NavSection[] = useMemo(() => (isSectioned(nav) ? nav : [{ items: nav }]), [nav]);
  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const activeIndex = useMemo(() => bestMatch(pathname, flat), [pathname, flat]);
  const activeItem = activeIndex >= 0 ? flat[activeIndex] : undefined;

  // Remember the narrow sidebar between visits
  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("cp-sidebar") === "collapsed");
    } catch {
      /* storage unavailable */
    }
  }, []);
  function toggleCollapsed() {
    setCollapsed((value) => {
      try {
        window.localStorage.setItem("cp-sidebar", value ? "open" : "collapsed");
      } catch {
        /* storage unavailable */
      }
      return !value;
    });
  }

  // Keep the active item visible in a long sidebar (scrolls the sidebar only, never the page)
  useEffect(() => {
    const navEl = sideNavRef.current;
    const link = navEl?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!navEl || !link) return;
    const box = navEl.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      navEl.scrollTop += item.top - box.top - (box.height - item.height) / 2;
    }
  }, [activeIndex, collapsed]);

  // Close the mobile drawer after navigating
  useEffect(() => setMobileOpen(false), [pathname]);

  // "/" focuses search, as long as the user is not typing somewhere
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (!searchRef.current || searchRef.current.offsetParent === null) return;
      e.preventDefault();
      searchRef.current.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const roleLabel = ROLE_LABEL[session.role] ?? session.role;
  const roleTone = ROLE_TONE[session.role] ?? "neutral";
  const displayName = session.name || session.email;
  // The bell shows only when a caller passes real notifications.
  const unread = notifications?.filter((n) => n.unread).length ?? 0;

  const crumbs = useMemo(() => autoCrumbs(pathname, brandLine, flat), [pathname, brandLine, flat]);
  const crumbNode =
    breadcrumbs === false ? null : breadcrumbs ?? (crumbs.length > 0 ? <Breadcrumbs items={crumbs} /> : null);

  // Bottom tab bar: the first destinations, one per URL
  const tabs = useMemo(() => {
    const seen = new Set<string>();
    const unique = flat.filter((item) => {
      if (item.label.trim().startsWith("←") || seen.has(item.href)) return false;
      seen.add(item.href);
      return true;
    });
    const needsMore = unique.length > 4 || unique.length < flat.length;
    return { items: unique.slice(0, needsMore ? 3 : 4), needsMore };
  }, [flat]);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:text-base focus:font-medium focus:text-foreground focus:shadow-overlay"
      >
        Skip to main content
      </a>

      {/* ------------------------------------------------------------------ */}
      {/* Masthead                                                            */}
      {/* ------------------------------------------------------------------ */}
      <header className="sticky top-0 z-40 bg-masthead text-masthead-fg shadow-sm">
        <div className="flex h-16 items-center gap-1.5 px-2 sm:gap-3 sm:px-4 lg:px-5">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            className={cn(MASTHEAD_BTN, "gap-2 px-2.5 text-[0.9375rem] font-medium lg:hidden")}
            aria-haspopup="dialog"
            aria-expanded={mobileOpen}
          >
            <MenuIcon className="h-5 w-5" aria-hidden="true" />
            Menu
          </button>

          <Link
            href="/"
            className="flex min-h-[3rem] min-w-0 shrink items-center rounded-md pr-1 md:shrink-0"
            aria-label="Childcare Portal home"
          >
            <BrandMark variant="product" size="sm" compact className="sm:hidden" />
            <BrandMark variant="product" size="sm" className="hidden sm:inline-flex xl:hidden" />
            <BrandMark variant="agency" size="sm" className="hidden xl:inline-flex" />
          </Link>

          {/* Workspace name: a quiet label after a hairline divider, read as part of the brand lockup. */}
          <span className="hidden shrink-0 items-center gap-3 2xl:inline-flex">
            <span aria-hidden="true" className="h-8 w-px bg-line" />
            <span className="text-base font-semibold leading-tight text-foreground">{brandLine}</span>
          </span>

          <form action="/search" method="get" role="search" className="ml-auto hidden w-full min-w-0 max-w-xs md:block lg:max-w-sm">
            <label htmlFor="shell-search" className="sr-only">
              Search licensed centres
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-ink-500"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                id="shell-search"
                name="q"
                type="search"
                autoComplete="off"
                placeholder="Search centres"
                data-own-focus=""
                className="h-12 w-full rounded-md border border-line-strong bg-sunken pl-11 pr-4 text-base text-foreground transition-colors placeholder:text-ink-500 hover:border-ink-400 focus:border-focus focus:bg-surface focus:outline-none focus:ring-2 focus:ring-focus/25"
              />
            </div>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
            {region && (
              <span className="mr-1 hidden items-center gap-1.5 text-sm font-medium text-muted lg:inline-flex">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {region}
              </span>
            )}

            <ThemeToggle className="hidden sm:inline-flex" />

            {/* Notifications: hidden until a caller wires real ones in */}
            {notifications && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={cn(MASTHEAD_BTN, "relative w-12")}
                  aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
                >
                  <Bell className="h-5 w-5" aria-hidden="true" />
                  {unread > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-gold-500 ring-2 ring-masthead"
                    />
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[22rem] p-0">
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <p className="text-base font-semibold">Notifications</p>
                </div>
                <div className="max-h-[min(24rem,60dvh)] overflow-y-auto py-1">
                  {notifications.map((n) => (
                    <DropdownMenuItem key={n.id} asChild className="gap-3 rounded-none px-4">
                      <Link href={n.href ?? flat[0]?.href ?? "/"}>
                        <span
                          aria-hidden="true"
                          className={cn("h-2 w-2 shrink-0 rounded-full", n.unread ? "bg-gold-500" : "bg-ink-200")}
                        />
                        <span className={cn("min-w-0 flex-1", n.unread ? "font-semibold" : "font-medium")}>
                          {n.title}
                          {n.unread && <span className="sr-only"> (unread)</span>}
                        </span>
                        <span className="shrink-0 text-sm text-muted">{n.time}</span>
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            )}

            {/* User menu */}
            <UserMenu
              name={displayName}
              email={session.email}
              roleLabel={roleLabel}
              roleTone={roleTone}
              onSignOut={() => signOutRef.current?.requestSubmit()}
            />
          </div>
        </div>
        <div className="flag-rule" aria-hidden="true" />
      </header>

      <form ref={signOutRef} action="/api/auth/logout" method="post" className="hidden" aria-hidden="true" />

      <div className="flex flex-1">
        {/* ---------------------------------------------------------------- */}
        {/* Sidebar (desktop). Narrow mode keeps a label under every icon.    */}
        {/* ---------------------------------------------------------------- */}
        <aside
          className={cn(
            "sticky top-[calc(4rem+4px)] hidden h-[calc(100dvh-4rem-4px)] shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 ease-out lg:flex",
            collapsed ? "w-[6.25rem]" : "w-[17rem]"
          )}
        >
          <nav ref={sideNavRef} aria-label={brandLine} className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
            <NavList sections={sections} flat={flat} activeIndex={activeIndex} collapsed={collapsed} />
          </nav>
          <div className="border-t border-line p-3">
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-pressed={collapsed}
              className={cn(
                "flex min-h-[3rem] w-full items-center gap-3 rounded-md px-3 text-[0.9375rem] font-medium text-muted transition-colors hover:bg-ink-100 hover:text-foreground",
                collapsed && "flex-col justify-center gap-1 px-1 py-2 text-xs"
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              {collapsed ? "Widen" : "Narrow menu"}
            </button>
          </div>
        </aside>

        {/* ---------------------------------------------------------------- */}
        {/* Main                                                              */}
        {/* ---------------------------------------------------------------- */}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          {crumbNode && (
            <div className="border-b border-line bg-surface">
              <div className="mx-auto flex min-h-[2.75rem] w-full max-w-page items-center px-2.5 sm:px-4.5 lg:px-6">
                {crumbNode}
              </div>
            </div>
          )}
          {/* A legacy page wider than the screen scrolls inside this area, never the whole document. */}
          <div className="mx-auto w-full max-w-page overflow-x-auto px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
            {children}
          </div>
        </main>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Bottom tab bar (mobile): icon and label, always                     */}
      {/* ------------------------------------------------------------------ */}
      <nav
        aria-label="Quick navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:hidden"
      >
        <ul className="mx-auto flex max-w-xl items-stretch">
          {tabs.items.map((item) => {
            const active = activeItem?.href === item.href;
            return (
              <li key={item.href} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-medium transition-colors focus-visible:-outline-offset-2",
                    active ? "text-brand-700" : "text-muted hover:text-foreground"
                  )}
                >
                  {active && <span aria-hidden="true" className="absolute inset-x-4 top-0 h-[3px] rounded-b-full bg-gold-500" />}
                  <span aria-hidden="true" className="[&>svg]:h-[1.375rem] [&>svg]:w-[1.375rem]">
                    {item.icon}
                  </span>
                  <span className="max-w-full truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
          {tabs.needsMore && (
            <li className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-haspopup="dialog"
                className="flex h-16 w-full flex-col items-center justify-center gap-1 px-1 text-xs font-medium text-muted transition-colors hover:text-foreground focus-visible:-outline-offset-2"
              >
                <MoreHorizontal className="h-[1.375rem] w-[1.375rem]" aria-hidden="true" />
                More
              </button>
            </li>
          )}
        </ul>
      </nav>

      {/* ------------------------------------------------------------------ */}
      {/* Off-canvas navigation (mobile)                                      */}
      {/* ------------------------------------------------------------------ */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="lg:hidden"
          onCloseAutoFocus={(e) => {
            // Return focus to the Menu button (it is not a Radix trigger).
            e.preventDefault();
            menuButtonRef.current?.focus();
          }}
        >
          <SheetHeader>
            <SheetTitle asChild>
              <div>
                <BrandMark variant="product" size="sm" />
              </div>
            </SheetTitle>
            <SheetDescription className="pt-1">{brandLine}</SheetDescription>
          </SheetHeader>
          <SheetBody className="px-3">
            <form action="/search" method="get" role="search" className="mb-4">
              <label htmlFor="drawer-search" className="sr-only">
                Search licensed centres
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="drawer-search"
                  name="q"
                  type="search"
                  autoComplete="off"
                  placeholder="Search centres"
                  className="input pl-11"
                />
              </div>
            </form>
            <nav aria-label={`${brandLine} (menu)`}>
              <NavList
                sections={sections}
                flat={flat}
                activeIndex={activeIndex}
                collapsed={false}
                onNavigate={() => setMobileOpen(false)}
              />
            </nav>
          </SheetBody>
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={displayName} />
              <div className="min-w-0">
                <p className="truncate text-base font-medium">{displayName}</p>
                <p className="text-sm text-muted">{roleLabel}</p>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function NavList({
  sections,
  flat,
  activeIndex,
  collapsed,
  onNavigate,
}: {
  sections: NavSection[];
  flat: NavItem[];
  activeIndex: number;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  let cursor = 0;
  return (
    <div className={collapsed ? "space-y-3" : "space-y-5"}>
      {sections.map((section, sIdx) => (
        <div key={sIdx}>
          {section.label &&
            (collapsed ? (
              <div aria-hidden="true" className="mx-2 mb-3 border-t border-line" />
            ) : (
              <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">{section.label}</p>
            ))}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const index = cursor++;
              const active = index === activeIndex && flat[index] === item;
              return (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex min-h-[3rem] items-center gap-3 rounded-md px-3 text-base font-medium transition-colors",
                      collapsed && "flex-col justify-center gap-1 px-1 py-2 text-center",
                      active ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-100 hover:text-foreground"
                    )}
                  >
                    {active && (
                      <span aria-hidden="true" className="absolute inset-y-2 -left-3 w-1 rounded-r-full bg-gold-500" />
                    )}
                    {item.icon && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "shrink-0 transition-colors [&>svg]:h-5 [&>svg]:w-5",
                          active ? "text-brand-700" : "text-ink-500 group-hover:text-ink-700"
                        )}
                      >
                        {item.icon}
                      </span>
                    )}
                    <span className={collapsed ? "line-clamp-2 text-xs leading-tight" : "truncate"}>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function UserMenu({
  name,
  email,
  roleLabel,
  roleTone,
  onSignOut,
}: {
  name: string;
  email: string;
  roleLabel: string;
  roleTone: BadgeTone;
  onSignOut: () => void;
}) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${name}, ${roleLabel}`}
        className="ml-0.5 flex h-12 shrink-0 items-center gap-2.5 rounded-full py-1 pl-1.5 pr-1.5 text-left transition-colors hover:bg-masthead-fg/[0.08] sm:pr-2.5"
      >
        <Avatar name={name} className="bg-brand-50 text-brand-800 ring-brand-200" />
        <span className="hidden min-w-0 flex-col leading-tight lg:flex">
          <span className="max-w-[9rem] truncate text-[0.9375rem] font-semibold text-foreground">{name}</span>
          <span className="text-xs font-medium text-muted">{roleLabel}</span>
        </span>
        <ChevronDown className="hidden h-4 w-4 text-muted sm:block" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-72">
        <div className="px-3 py-2.5">
          <p className="truncate text-base font-semibold">{name}</p>
          <p className="truncate text-sm text-muted">{email}</p>
          <Badge tone={roleTone} className="mt-2">
            {roleLabel}
          </Badge>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Colour theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={mounted ? theme : undefined} onValueChange={setTheme}>
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value} onSelect={(e) => e.preventDefault()}>
              <Icon aria-hidden="true" />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/" className="cursor-pointer">
            <Globe aria-hidden="true" />
            Public site
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/login?switch=1" className="cursor-pointer">
            <ArrowLeftRight aria-hidden="true" />
            Switch account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onSignOut}>
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* -------------------------------------------------------------------------- */

function isSectioned(nav: NavItem[] | NavSection[]): nav is NavSection[] {
  return nav.length > 0 && (nav[0] as NavSection).items !== undefined;
}

function pathOf(href: string): string {
  return href.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
}

/** Longest nav href that prefixes the current path; the first one wins a tie. */
function bestMatch(pathname: string, items: NavItem[]): number {
  let best = -1;
  let bestLength = -1;
  items.forEach((item, i) => {
    const href = pathOf(item.match ?? item.href);
    const matches = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
    if (matches && href.length > bestLength) {
      best = i;
      bestLength = href.length;
    }
  });
  return best;
}

function looksLikeId(segment: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(segment) || (segment.length >= 12 && /\d/.test(segment)) || /^\d+$/.test(segment);
}

function humanise(segment: string): string {
  const words = decodeURIComponent(segment).replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Breadcrumbs derived from the URL. Only known destinations become links. */
function autoCrumbs(pathname: string, brandLine: string, items: NavItem[]): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length < 2) return [];
  const known = new Map(items.map((item) => [pathOf(item.href), item.label] as const));
  let path = `/${segments[0]}`;
  const crumbs: Crumb[] = [{ label: brandLine, href: path }];
  for (let i = 1; i < segments.length; i++) {
    path += `/${segments[i]}`;
    const navLabel = known.get(path);
    crumbs.push({
      label: navLabel ?? (looksLikeId(segments[i]) ? "Details" : humanise(segments[i])),
      href: navLabel ? path : undefined,
    });
  }
  return crumbs;
}
