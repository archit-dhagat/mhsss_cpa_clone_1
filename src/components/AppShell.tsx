"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogOut, Shield, Menu, ChevronDown, UserCircle2 } from "lucide-react";
import type { SessionPayload } from "@/lib/session";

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

const ROLE_LABEL: Record<string, string> = {
  APPLICANT: "Provider",
  PARENT: "Family",
  REGULATOR: "Regulator",
  INSPECTOR: "Inspector",
  ADMIN: "Administrator",
};

const ROLE_TONE: Record<string, string> = {
  APPLICANT: "bg-sky-100 text-sky-800",
  PARENT: "bg-emerald-100 text-emerald-800",
  REGULATOR: "bg-indigo-100 text-indigo-800",
  INSPECTOR: "bg-amber-100 text-amber-800",
  ADMIN: "bg-slate-200 text-slate-800",
};

export function AppShell({
  session,
  nav,
  brandLine,
  children,
}: {
  session: SessionPayload;
  /** Flat list of nav items (back-compat) or sectioned list. */
  nav: NavItem[] | NavSection[];
  brandLine: string;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the user menu on outside click / Escape
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // Normalize to sectioned nav
  const sections: NavSection[] = isSectioned(nav) ? nav : [{ items: nav }];
  const roleLabel = ROLE_LABEL[session.role] ?? session.role;
  const roleTone = ROLE_TONE[session.role] ?? "bg-slate-100 text-slate-700";
  const initials = (session.name || session.email)
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar — fixed/overlay on mobile, static on lg+ */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-navy-900 text-white flex flex-col transform transition-transform lg:relative lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <Link
          href="/"
          className="px-5 py-4 lg:py-5 border-b border-navy-800 flex items-center gap-2"
          onClick={() => setMobileOpen(false)}
        >
          <Shield className="h-6 w-6 text-accent-500" />
          <div>
            <div className="text-lg font-bold leading-none">Aegis</div>
            <div className="text-xs text-navy-200 mt-1">{brandLine}</div>
          </div>
        </Link>
        <nav className="flex-1 px-3 py-3 lg:py-4 space-y-1 overflow-y-auto">
          {sections.map((section, sIdx) => (
            <div key={sIdx} className={sIdx === 0 ? "" : "pt-3 mt-2 border-t border-navy-800"}>
              {section.label && (
                <div className="px-3 pb-1 text-[10px] uppercase tracking-wider font-semibold text-navy-300">
                  {section.label}
                </div>
              )}
              {section.items.map((item) => (
                <Link
                  key={item.href + item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 text-sm rounded-md text-navy-100 hover:bg-navy-800 hover:text-white transition"
                >
                  {item.icon && <span className="text-navy-300">{item.icon}</span>}
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      {/* Backdrop when mobile nav is open */}
      {mobileOpen && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden -ml-1 p-1.5 rounded text-slate-700 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-xs uppercase tracking-wider text-slate-500 truncate flex-1">
            {brandLine}
          </div>

          {/* User pill / dropdown — top right */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              className="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 border border-slate-200 hover:bg-slate-50 transition"
            >
              <span className="h-7 w-7 rounded-full bg-navy-900 text-white text-xs font-bold flex items-center justify-center">
                {initials || <UserCircle2 className="h-4 w-4" />}
              </span>
              <span className="hidden sm:flex flex-col items-start leading-tight min-w-0">
                <span className="text-sm font-semibold text-navy-900 truncate max-w-[160px]">
                  {session.name}
                </span>
                <span className={`text-[10px] uppercase tracking-wider px-1.5 rounded ${roleTone}`}>
                  {roleLabel}
                </span>
              </span>
              <ChevronDown className="h-4 w-4 text-slate-500" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-slate-200 z-40"
              >
                <div className="px-4 py-3 border-b border-slate-100">
                  <div className="text-sm font-semibold text-navy-900 truncate">{session.name}</div>
                  <div className="text-xs text-slate-500 truncate">{session.email}</div>
                  <span
                    className={`mt-2 inline-block text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded ${roleTone}`}
                  >
                    {roleLabel}
                  </span>
                </div>
                <form action="/api/auth/logout" method="post">
                  <button
                    type="submit"
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-b-lg"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </form>
              </div>
            )}
          </div>
        </header>
        <div className="flex-1 px-4 sm:px-6 lg:px-8 py-4 lg:py-6 max-w-[1400px] w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

function isSectioned(nav: NavItem[] | NavSection[]): nav is NavSection[] {
  return nav.length > 0 && (nav[0] as NavSection).items !== undefined;
}
