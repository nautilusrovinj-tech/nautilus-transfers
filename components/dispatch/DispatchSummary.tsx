"use client";

import { Transfer } from "@/types/transfer";
import { hhmm, isOpen, needsDriver } from "@/lib/dispatch/insights";
import { toDateKey } from "@/lib/dates";

interface Props {
  transfers: Transfer[];
}

function minutesUntil(date: string, time: string) {
  const now = new Date();
  const nowKey = toDateKey(now);
  if (date !== nowKey) return null;

  const zagrebNow = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Zagreb",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);

  const [nh, nm] = zagrebNow.split(":").map(Number);
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m - (nh * 60 + nm);
}

function formatIn(minutes: number) {
  if (minutes < 60) return `in ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `in ${h} h ${m} min` : `in ${h} h`;
}

const euro = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export default function DispatchSummary({ transfers }: Props) {
  const active = transfers.filter((t) => t.status !== "Cancelled");
  const unassigned = active.filter(needsDriver);

  const count = (type: string) =>
    active.filter((t) => t.transferType === type).length;

  const today = toDateKey();
  const upcoming = active
    .filter((t) => isOpen(t) && t.date === today && t.time)
    .map((t) => ({ t, mins: minutesUntil(t.date, t.time) }))
    .filter((x) => x.mins !== null && x.mins >= 0)
    .sort((a, b) => (a.mins ?? 0) - (b.mins ?? 0));

  const next = upcoming[0];

  const revenue = active.reduce((sum, t) => sum + (Number(t.price) || 0), 0);
  const cash = active
    .filter((t) => t.paymentMethod === "Cash")
    .reduce((sum, t) => sum + (Number(t.price) || 0), 0);

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="text-xs font-medium text-slate-500">Transfers</div>
        <div className="mt-1 font-heading text-3xl font-semibold tabular">
          {active.length}
        </div>
        <div className="mt-0.5 text-xs text-slate-500">
          {count("Arrival")} arrivals · {count("Departure")} departures ·{" "}
          {count("Tour") + count("Local")} other
        </div>
      </div>

      <div
        className={`rounded-2xl border p-4 ${
          unassigned.length
            ? "border-amber-300 bg-attention-soft text-amber-900"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="text-xs font-semibold">Need a driver</div>
        <div className="mt-1 font-heading text-3xl font-semibold tabular">
          {unassigned.length}
        </div>
        <div className="mt-0.5 text-xs">
          {unassigned.length
            ? `First at ${hhmm(
                [...unassigned].sort((a, b) =>
                  `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
                )[0].time
              )}`
            : "Everything is assigned"}
        </div>
      </div>

      <div className="rounded-2xl bg-navy p-4 text-white">
        <div className="text-xs font-medium text-slate-300">
          Next pickup{next ? ` · ${formatIn(next.mins ?? 0)}` : ""}
        </div>
        <div className="mt-1 font-heading text-3xl font-semibold tabular">
          {next ? hhmm(next.t.time) : "–"}
        </div>
        <div className="mt-0.5 truncate text-xs text-slate-300">
          {next
            ? `${next.t.pickup || "–"} → ${next.t.destination || "–"}`
            : "No more pickups today"}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="text-xs font-medium text-slate-500">Revenue</div>
        <div className="mt-1 font-heading text-3xl font-semibold tabular">
          {euro.format(revenue)}
        </div>
        <div className="mt-0.5 text-xs text-slate-500">
          {euro.format(cash)} cash · {euro.format(revenue - cash)} invoice
        </div>
      </div>
    </div>
  );
}
