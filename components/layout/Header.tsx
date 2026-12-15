"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { createClient } from "@/lib/supabase/client";
import { APP_TIME_ZONE } from "@/lib/dates";

const TITLES: [string, string][] = [
  ["/calendar/month", "Operations planner"],
  ["/dashboard", "Dashboard"],
  ["/dispatch", "Dispatch"],
  ["/calendar", "Calendar"],
  ["/transfers", "All transfers"],
  ["/drivers", "Drivers"],
  ["/vehicles", "Vehicles"],
  ["/partners", "Partners"],
  ["/reports", "Reports"],
];

const todayLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
});

export default function Header() {
  const pathname = usePathname();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  const section =
    TITLES.find(([route]) => pathname.startsWith(route))?.[1] ??
    "Nautilus";

  return (
    <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur lg:flex">
      <div className="flex min-w-0 items-baseline gap-3">
        <span className="truncate font-heading text-lg font-semibold text-slate-900">
          {section}
        </span>
        <span className="text-sm text-slate-500">
          {todayLabel.format(new Date())}
        </span>
      </div>

      {email && (
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-slate-600 xl:block">
            {email}
          </span>
          <div
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-sm font-bold uppercase text-white"
          >
            {email[0]}
          </div>
        </div>
      )}
    </header>
  );
}
