"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/calendar", label: "Calendar" },
  { href: "/today", label: "Today" },
  { href: "/progress", label: "Progress" },
  { href: "/plan", label: "Plan" },
  { href: "/profile", label: "Profile" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const hideNav = path.startsWith("/onboarding") || path === "/";

  return (
    <div className="min-h-screen bg-base-100 text-base-content">
      {!hideNav && (
        <div className="navbar bg-base-200 border-b border-base-300 px-4 sticky top-0 z-40">
          <div className="flex-1">
            <Link href="/dashboard" className="text-lg font-semibold tracking-tight">
              Hybrid<span className="text-primary">Marathon</span>
            </Link>
          </div>
          <div className="flex-none hidden md:flex gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`btn btn-sm ${path.startsWith(l.href) ? "btn-primary" : "btn-ghost"}`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}
      <main className={hideNav ? "" : "pb-24 md:pb-8"}>{children}</main>
      {!hideNav && (
        <div className="dock dock-sm bg-base-200 border-t border-base-300 md:hidden pb-[env(safe-area-inset-bottom)]">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={path.startsWith(l.href) ? "dock-active" : ""}
              aria-current={path.startsWith(l.href) ? "page" : undefined}
            >
              <span className="dock-label text-[10px]">{l.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
