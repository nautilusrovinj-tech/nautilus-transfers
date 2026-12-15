"use client";

import { APP_TIME_ZONE } from "@/lib/dates";

interface Props {
  name: string;
  remaining: number;
  completed: number;
  dateLabel: string;
}

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: APP_TIME_ZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DriverHeader({
  name,
  remaining,
  completed,
  dateLabel,
}: Props) {
  const firstName = name.split(" ")[0];

  return (
    <header className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-slate-500">
          {dateLabel} · {remaining} left
          {completed ? ` · ${completed} done` : ""}
        </p>
        <h1 className="truncate font-heading text-2xl font-bold text-slate-900">
          {greeting()}
          {firstName ? `, ${firstName}` : ""}
        </h1>
      </div>
      {firstName && (
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white"
        >
          {firstName[0]}
        </div>
      )}
    </header>
  );
}
