"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
  Car,
  ChartColumn,
  Compass,
  Handshake,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  RadioTower,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Operations",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { name: "Dispatch", href: "/dispatch", icon: RadioTower },
      { name: "Calendar", href: "/calendar", icon: CalendarDays },
      { name: "All transfers", href: "/transfers", icon: ListOrdered },
    ],
  },
  {
    label: "Fleet",
    items: [
      { name: "Drivers", href: "/drivers", icon: Users },
      { name: "Vehicles", href: "/vehicles", icon: Car },
    ],
  },
  {
    label: "Business",
    items: [
      { name: "Partners", href: "/partners", icon: Handshake },
      { name: "Reports", href: "/reports", icon: ChartColumn },
    ],
  },
];

function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
        <Compass size={20} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="truncate font-heading text-lg font-bold leading-tight text-white">
          Nautilus
        </div>
        <div className="truncate text-xs text-slate-400">
          Transfers
        </div>
      </div>
    </div>
  );
}

function NavList({
  isActive,
  onNavigate,
}: {
  isActive: (href: string) => boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Main" className="flex-1 space-y-6 overflow-y-auto px-3 py-6">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {group.label}
          </div>
          <div className="space-y-1">
            {group.items.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                    active
                      ? "bg-navy-soft text-white"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon
                    size={18}
                    aria-hidden="true"
                    className={active ? "text-teal-300" : "text-slate-400"}
                  />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/");
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
  }

  const footer = (
    <div className="border-t border-white/10 p-3">
      <button
        type="button"
        onClick={signOut}
        className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
      >
        <LogOut size={18} aria-hidden="true" className="text-slate-400" />
        Sign out
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-navy lg:flex">
        <div className="px-4 pt-6">
          <Brand />
        </div>
        <NavList isActive={isActive} />
        {footer}
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden">
        <div className="fixed inset-x-0 top-0 z-40 flex h-[calc(4rem+env(safe-area-inset-top))] items-center gap-3 bg-navy px-3 pt-[env(safe-area-inset-top)]">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition hover:bg-white/10"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
          <Brand />
        </div>

        <div className="h-16" />

        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
          >
            <aside
              className="flex h-full w-72 max-w-[85vw] flex-col bg-navy shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 pt-5">
                <Brand />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10"
                >
                  <X size={22} aria-hidden="true" />
                </button>
              </div>
              <NavList
                isActive={isActive}
                onNavigate={() => setMobileOpen(false)}
              />
              {footer}
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
