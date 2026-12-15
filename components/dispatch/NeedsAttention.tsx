"use client";

import { Transfer } from "@/types/transfer";
import {
  guestNotConfirmed,
  hhmm,
  needsDriver,
} from "@/lib/dispatch/insights";

interface Props {
  transfers: Transfer[];
  partnerRequests: number;
  conflicts: Map<string, Transfer>;
}

interface Item {
  tone: "red" | "amber" | "grey";
  title: string;
  detail: string;
}

const DOT = {
  red: "bg-red-600",
  amber: "bg-amber-500",
  grey: "bg-slate-400",
};

export default function NeedsAttention({
  transfers,
  partnerRequests,
  conflicts,
}: Props) {
  const items: Item[] = [];

  const clashing = transfers.filter((t) => conflicts.has(t.id));
  if (clashing.length) {
    items.push({
      tone: "red",
      title: `${clashing.length} driver clash${clashing.length > 1 ? "es" : ""}`,
      detail: `Same driver less than 60 min apart, first at ${hhmm(
        clashing[0].time
      )}.`,
    });
  }

  if (partnerRequests) {
    items.push({
      tone: "amber",
      title: `${partnerRequests} partner request${
        partnerRequests > 1 ? "s" : ""
      } waiting`,
      detail: "Confirm or decline them above the run sheet.",
    });
  }

  const unassigned = transfers.filter(needsDriver);
  if (unassigned.length) {
    items.push({
      tone: "amber",
      title: `${unassigned.length} transfer${
        unassigned.length > 1 ? "s" : ""
      } without a driver`,
      detail: "Open the row to assign a driver and vehicle.",
    });
  }

  const noVehicle = transfers.filter(
    (t) => !needsDriver(t) && t.driverId && !t.vehicleId && t.status !== "Cancelled" && t.status !== "Completed"
  );
  if (noVehicle.length) {
    items.push({
      tone: "grey",
      title: `${noVehicle.length} without a vehicle`,
      detail: "Driver is set but no vehicle is assigned.",
    });
  }

  const unconfirmed = transfers.filter(guestNotConfirmed);
  if (unconfirmed.length) {
    items.push({
      tone: "grey",
      title: `${unconfirmed.length} guest${
        unconfirmed.length > 1 ? "s" : ""
      } not confirmed`,
      detail: "No WhatsApp or email confirmation sent yet.",
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="font-heading text-base font-semibold text-slate-900">
        Needs attention
      </h2>

      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          All clear for this period.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {items.map((item) => (
            <li key={item.title} className="flex gap-3 text-sm">
              <span
                aria-hidden="true"
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[item.tone]}`}
              />
              <span>
                <span className="block font-semibold text-slate-900">
                  {item.title}
                </span>
                <span className="block text-slate-500">{item.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
