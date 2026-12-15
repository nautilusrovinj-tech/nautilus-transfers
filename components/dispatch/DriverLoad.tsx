"use client";

import { Transfer } from "@/types/transfer";
import { hhmm } from "@/lib/dispatch/insights";

interface Props {
  schedule: {
    driverId: string;
    driverName: string;
    transfers: Transfer[];
  }[];
}

export default function DriverLoad({ schedule }: Props) {
  const max = Math.max(1, ...schedule.map((d) => d.transfers.length));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="font-heading text-base font-semibold text-slate-900">
        Drivers
      </h2>

      {schedule.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          No driver has a job in this period yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-4">
          {schedule.map((d) => {
            const jobs = d.transfers.length;
            const heavy = jobs / max > 0.75 && jobs >= 4;

            return (
              <li key={d.driverId} className="text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold text-slate-900">
                    {d.driverName}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500 tabular">
                    {jobs} job{jobs !== 1 ? "s" : ""} ·{" "}
                    {hhmm(d.transfers[0]?.time)}–
                    {hhmm(d.transfers[jobs - 1]?.time)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                  <div
                    className={`h-1.5 rounded-full ${
                      heavy ? "bg-amber-500" : "bg-brand"
                    }`}
                    style={{ width: `${(jobs / max) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
