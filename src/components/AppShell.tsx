"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icons: Record<string, React.ReactNode> = {
  Home: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  Today: <><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></>,
  Plan: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  Progress: <><path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/></>,
  Profile: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
};
const links = [
  { href: "/dashboard", label: "Home" },
  { href: "/today", label: "Today" },
  { href: "/plan", label: "Plan" },
  { href: "/progress", label: "Progress" },
  { href: "/profile", label: "Profile" },
];

function Icon({ name }: { name: string }) {
  return <svg className="size-[19px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}
function Brand() {
  return <Link href="/dashboard" className="flex items-center gap-2.5 font-extrabold tracking-tight text-[17px]"><span className="flex size-8 items-center justify-center rounded-[10px] bg-[#c8f16a] text-[#142009] text-lg">↗</span> MILE<span className="text-[#c8f16a] -ml-2">/</span>FORM</Link>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const hideNav = path.startsWith("/onboarding") || path === "/";
  const active = (href: string) => path.startsWith(href) || (href === "/plan" && (path.startsWith("/calendar") || path.startsWith("/workout")));
  if (hideNav) return <main>{children}</main>;
  return <div className="min-h-screen">
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[220px] flex-col border-r border-[#2a302d] bg-[#121614] px-5 py-7 md:flex">
      <div className="px-1"><Brand /></div>
      <p className="app-eyebrow mt-14 px-3">Your training</p>
      <nav aria-label="Primary" className="mt-4 space-y-1">
        {links.map((item) => <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${active(item.href) ? "bg-[#273321] text-[#c8f16a]" : "text-[#94a098] hover:bg-[#1d2420] hover:text-white"}`}><Icon name={item.label}/>{item.label}</Link>)}
      </nav>
      <div className="mt-auto rounded-2xl border border-[#39482e] bg-[#1d281a] p-4">
        <p className="app-eyebrow text-[#bbd695]">The long game</p>
        <p className="mt-2 text-sm font-semibold leading-snug text-[#e4f4d1]">Small steps.<br/>Strong finish.</p>
      </div>
    </aside>
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#2a302d] bg-[#121614]/95 px-5 backdrop-blur md:hidden"><Brand/><Link href="/profile" className="flex size-9 items-center justify-center rounded-full border border-[#3c4740] text-[#b2beb5]" aria-label="Profile"><Icon name="Profile"/></Link></header>
    <main className="pb-24 md:ml-[220px] md:pb-12">{children}</main>
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-[#2a302d] bg-[#151a17]/95 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden">
      {links.map((item) => <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined} className={`flex min-w-12 flex-col items-center gap-1 px-2 py-1 text-[10px] font-semibold ${active(item.href) ? "text-[#c8f16a]" : "text-[#89968d]"}`}><Icon name={item.label}/>{item.label}</Link>)}
    </nav>
  </div>;
}
