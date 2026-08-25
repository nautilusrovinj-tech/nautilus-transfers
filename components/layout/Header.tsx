"use client";

import { usePathname } from "next/navigation";

export default function Header() {
  const pathname = usePathname();

  const titles: Record<string, string> = {
    "/dashboard": "Dashboard",
    "/dispatch": "Dispatch",
    "/calendar": "Calendar",
    "/calendar/month": "Operations Planner",
    "/transfers": "Transfers",
    "/drivers": "Drivers",
    "/vehicles": "Vehicles",
    "/partners": "Partners",
    "/reports": "Reports",
  };

  const pageTitle =
    Object.entries(titles).find(([route]) =>
      pathname.startsWith(route)
    )?.[1] ?? "Nautilus";

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full min-w-0 max-w-full items-center justify-between overflow-hidden border-b border-slate-200 bg-white px-4 sm:px-6">
      {/* Left */}
      <div className="min-w-0 flex-1 overflow-hidden">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:text-xs">
          Nautilus Transfers
        </p>

        <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
          {pageTitle}
        </h1>
      </div>

      {/* Right */}
      <div className="ml-3 flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="hidden text-right md:block">
          <p className="text-sm font-semibold text-slate-800">
            Dispatcher
          </p>

          <p className="text-xs text-slate-500">
            Welcome back
          </p>
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white sm:h-10 sm:w-10">
          N
        </div>
      </div>
    </header>
  );
}