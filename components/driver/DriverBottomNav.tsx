"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, History, UserRound } from "lucide-react";

const ITEMS = [
  { href: "/driver", label: "Today", icon: CalendarCheck },
  { href: "/driver/history", label: "History", icon: History },
  { href: "/driver/profile", label: "Profile", icon: UserRound },
];

export default function DriverBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Driver"
      className="border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-md grid-cols-3">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                active ? "text-brand" : "text-slate-500"
              }`}
            >
              <Icon size={22} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
