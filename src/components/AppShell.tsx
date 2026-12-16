"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  LogOut,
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
import { Tooltip } from "@/components/ui/tooltip";

export interface NavItem {
  href: string;
  label: string;
  icon?: React.ReactNode;
}

export interface NavSection {
  /** Optional small-caps section header. Omit on the first/unsectioned group. */
  label?: string;
  items: NavItem[];
}

export interface ShellNotification {
  id: string;
  title: string;
  body?: string;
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
  /** Replaces the built-in sample notifications. */
  notifications?: ShellNotification[];
}

const ROLE_LABEL: Record<string, string> = {
  APPLICANT: "Provider",
  PARENT: "Parent",
  REGULATOR: "CPA officer",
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

/** Static, clearly-labelled sample notifications for the demonstration. */
const SAMPLE_NOTIFICATIONS: Record<string, ShellNotification[]> = {
  APPLICANT: [
    { id: "a1", title: "Inspection visit proposed", body: "Confirm a date for your pre-licence inspection.", time: "Today", unread: true },
    { id: "a2", title: "Document accepted", body: "Your fire safety certificate was accepted.", time: "Yesterday", unread: true },
    { id: "a3", title: "Licence renewal opens soon", body: "You can start your renewal 60 days before expiry.", time: "3 days ago" },
  ],
  PARENT: [
    { id: "p1", title: "Subsidy application received", body: "We will tell you when a decision is made.", time: "Today", unread: true },
    { id: "p2", title: "A document is needed", body: "Upload proof of employment to continue.", time: "2 days ago", unread: true },
    { id: "p3", title: "Your centre renewed its licence", time: "Last week" },
  ],
  INSPECTOR: [
    { id: "i1", title: "New visit assigned", body: "A pre-licence inspection was added to your queue.", time: "Today", unread: true },
    { id: "i2", title: "Schedule changed", body: "One visit this week moved to the afternoon.", time: "Yesterday" },
    { id: "i3", title: "Report returned for detail", time: "4 days ago" },
  ],
  STAFF: [
    { id: "s1", title: "New application submitted", body: "A centre is waiting for initial review.", time: "Today", unread: true },
    { id: "s2", title: "Inspection report ready", body: "A licence decision can now be made.", time: "Today", unread: true },
    { id: "s3", title: "Documents re-submitted", body: "A provider replied to your request.", time: "Yesterday" },
  ],
};

const MASTHEAD_BTN =
  "tap-target inline-flex h-9 shrink-0 items-center justify-center rounded-md text-paper/80 transition-colors hover:bg-paper/10 hover:text-paper focus-visible:outline-paper";

export function AppShell({ session, nav, brandLine, children, region, breadcrumbs, notifications }: AppShellProps) {
  const pathname = usePathname() ?? "";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const signOutRef = useRef<HTMLFormElement>(null);

  // Normalise to sectioned nav
  const sections: NavSection[] = useMemo(() => (isSectioned(nav) ? nav : [{ items: nav }]), [nav]);
  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const activeIndex = useMemo(() => bestMatch(pathname, flat), [pathname, flat]);
  const activeItem = activeIndex >= 0 ? flat[activeIndex] : undefined;

  // Remember the collapsed sidebar between visits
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
  const notes =
    notifications ??
    SAMPLE_NOTIFICATIONS[session.role === "REGULATOR" || session.role === "ADMIN" ? "STAFF" : session.role] ??
    SAMPLE_NOTIFICATIONS.STAFF;
  const unread = notes.filter((n) => n.unread).length;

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
    const needsMore = unique.length > 5 || unique.length < flat.length;
    return { items: unique.slice(0, needsMore ? 4 : 5), needsMore };
  }, [flat]);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-surface focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-overlay"
      >
        Skip to main content
      </a>

      {/* ------------------------------------------------------------------ */}
      {/* Masthead                                                            */}
      {/* ------------------------------------------------------------------ */}
      <header className="sticky top-0 z-40 bg-masthead text-masthead-fg">
        <div className="flex h-14 items-center gap-1.5 px-2.5 sm:gap-3 sm:px-4 lg:px-5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className={cn(MASTHEAD_BTN, "w-9 lg:hidden")}
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-expanded={mobileOpen}
          >
            <MenuIcon className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link
            href="/"
            className="flex min-w-0 shrink items-center rounded-md py-1 pr-1 focus-visible:outline-paper"
            aria-label="Childcare Portal home"
          >
            <BrandMark variant="product" tone="inverse" size="sm" className="xl:hidden" />
            <BrandMark variant="agency" tone="inverse" size="sm" className="hidden xl:inline-flex" />
          </Link>

          <span
            className="ml-1 hidden shrink-0 items-center rounded-full border border-paper/20 bg-paper/5 px-2.5 py-1 text-xs font-medium text-paper/90 md:inline-flex"
            title="You are in this workspace"
          >
            {brandLine}
          </span>

          <form action="/search" method="get" role="search" className="ml-auto hidden w-full max-w-xs md:block lg:max-w-sm">
            <label htmlFor="shell-search" className="sr-only">
              Search licensed centres
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-paper/60"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                id="shell-search"
                name="q"
                type="search"
                autoComplete="off"
                placeholder="Search licensed centres"
                data-own-focus=""
                className="h-9 w-full rounded-md border border-paper/15 bg-paper/10 pl-9 pr-9 text-sm text-paper placeholder:text-paper/60 transition-colors hover:bg-paper/15 focus:border-paper/60 focus:bg-paper/15 focus:outline-none focus:ring-2 focus:ring-paper/25"
              />
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-paper/20 px-1.5 font-mono text-2xs leading-4 text-paper/60 lg:block"
              >
                /
              </kbd>
            </div>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 md:ml-0">
            {region && (
              <span className="mr-1 hidden items-center gap-1.5 text-xs font-medium text-paper/80 lg:inline-flex">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {region}
              </span>
            )}

            <Link href="/search" className={cn(MASTHEAD_BTN, "w-9 md:hidden")} aria-label="Search licensed centres">
              <Search className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
            </Link>

            <ThemeToggle tone="inverse" className="hidden sm:inline-flex" />

            {/* Notifications (sample content) */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(MASTHEAD_BTN, "relative w-9")}
                aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
              >
                <Bell className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                {unread > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-masthead"
                    style={{ backgroundColor: "rgb(var(--flag-gold))" }}
                  />
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[22rem] p-0">
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <p className="text-sm font-semibold">Notifications</p>
                  <Badge tone="neutral" size="sm">
                    Sample
                  </Badge>
                </div>
                <div className="max-h-[min(24rem,60dvh)] overflow-y-auto py-1">
                  {notes.map((n) => (
                      <DropdownMenuItem key={n.id} asChild className="items-start gap-3 rounded-none px-4 py-2.5">
                        <Link href={n.href ?? flat[0]?.href ?? "/"}>
                          <span
                            aria-hidden="true"
                            className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.unread ? "bg-gold-500" : "bg-ink-200")}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-3">
                              <span className={cn("text-sm", n.unread ? "font-semibold" : "font-medium")}>{n.title}</span>
                              <span className="shrink-0 text-xs text-muted">{n.time}</span>
                            </span>
                            {n.body && <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted">{n.body}</span>}
                          </span>
                        </Link>
                      </DropdownMenuItem>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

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
        {/* Sidebar (desktop)                                                 */}
        {/* ---------------------------------------------------------------- */}
        <aside
          className={cn(
            "sticky top-[calc(3.5rem+3px)] hidden h-[calc(100dvh-3.5rem-3px)] shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 ease-out lg:flex",
            collapsed ? "w-[4.25rem]" : "w-64"
          )}
        >
          <nav aria-label={brandLine} className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
            <NavList sections={sections} flat={flat} activeIndex={activeIndex} collapsed={collapsed} />
          </nav>
          <div className="border-t border-line p-3">
            <Tooltip label="Expand sidebar" side="right" disabled={!collapsed}>
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-pressed={collapsed}
                className={cn(
                  "flex min-h-[2.5rem] w-full items-center gap-3 rounded-md px-2.5 text-sm font-medium text-muted transition-colors hover:bg-ink-100 hover:text-foreground",
                  collapsed && "justify-center px-0"
                )}
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
                )}
                {!collapsed && <span>Collapse</span>}
              </button>
            </Tooltip>
          </div>
        </aside>

        {/* ---------------------------------------------------------------- */}
        {/* Main                                                              */}
        {/* ---------------------------------------------------------------- */}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          {crumbNode && (
            <div className="border-b border-line bg-surface/70">
              <div className="mx-auto flex min-h-[2.5rem] w-full max-w-page items-center px-3 sm:px-5 lg:px-7">
                {crumbNode}
              </div>
            </div>
          )}
          <div className="mx-auto w-full max-w-page px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">{children}</div>
        </main>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Bottom tab bar (mobile)                                             */}
      {/* ------------------------------------------------------------------ */}
      <nav
        aria-label="Quick navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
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
                    "relative flex h-[3.75rem] flex-col items-center justify-center gap-1 px-1 text-2xs font-medium transition-colors focus-visible:-outline-offset-2",
                    active ? "text-brand-700" : "text-muted hover:text-foreground"
                  )}
                >
                  {active && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-primary" />}
                  <span aria-hidden="true" className="[&>svg]:h-5 [&>svg]:w-5">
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
                className="flex h-[3.75rem] w-full flex-col items-center justify-center gap-1 px-1 text-2xs font-medium text-muted transition-colors hover:text-foreground focus-visible:-outline-offset-2"
              >
                <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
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
        <SheetContent side="left" className="lg:hidden">
          <SheetHeader>
            <SheetTitle asChild>
              <div>
                <BrandMark variant="product" size="sm" />
              </div>
            </SheetTitle>
            <SheetDescription className="pt-1">{brandLine}</SheetDescription>
          </SheetHeader>
          <SheetBody className="px-3">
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
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar name={displayName} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{displayName}</p>
                <p className="text-xs text-muted">{roleLabel}</p>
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
    <div className="space-y-5">
      {sections.map((section, sIdx) => (
        <div key={sIdx}>
          {section.label &&
            (collapsed ? (
              <div aria-hidden="true" className="mx-2 mb-2 border-t border-line" />
            ) : (
              <p className="mb-1.5 px-2.5 text-2xs font-semibold uppercase tracking-[0.08em] text-muted">
                {section.label}
              </p>
            ))}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const index = cursor++;
              const active = index === activeIndex && flat[index] === item;
              const link = (
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex min-h-[2.5rem] items-center gap-3 rounded-md px-2.5 text-sm font-medium transition-colors",
                    collapsed && "justify-center px-0",
                    active ? "bg-brand-50 text-brand-800" : "text-ink-600 hover:bg-ink-100 hover:text-foreground"
                  )}
                >
                  {active && (
                    <span aria-hidden="true" className="absolute inset-y-2 -left-3 w-[3px] rounded-r-full bg-primary" />
                  )}
                  {item.icon && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "shrink-0 transition-colors [&>svg]:h-[1.125rem] [&>svg]:w-[1.125rem]",
                        active ? "text-brand-700" : "text-ink-400 group-hover:text-ink-600"
                      )}
                    >
                      {item.icon}
                    </span>
                  )}
                  {(!collapsed || !item.icon) && (
                    <span className={cn("truncate", collapsed && "text-xs")}>
                      {collapsed ? item.label.slice(0, 2) : item.label}
                    </span>
                  )}
                </Link>
              );
              return (
                <li key={item.href + item.label}>
                  <Tooltip label={item.label} side="right" disabled={!collapsed}>
                    {link}
                  </Tooltip>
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
        className="ml-1 flex h-10 shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-1 text-left transition-colors hover:bg-paper/10 focus-visible:outline-paper sm:pr-2"
      >
        <Avatar name={name} size="sm" className="h-8 w-8 bg-paper/15 text-paper ring-paper/25" />
        <span className="hidden min-w-0 flex-col leading-tight lg:flex">
          <span className="max-w-[9rem] truncate text-[0.8125rem] font-semibold text-paper">{name}</span>
          <span className="text-2xs font-medium text-paper/70">{roleLabel}</span>
        </span>
        <ChevronDown className="hidden h-4 w-4 text-paper/70 sm:block" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64">
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-xs text-muted">{email}</p>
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
    const href = pathOf(item.href);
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
