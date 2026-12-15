"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import DispatchCard from "./DispatchCard";
import StatusBadge from "@/components/ui/StatusBadge";

import { Transfer } from "@/types/transfer";
import {
  hhmm,
  isOpen,
  needsDriver,
  pax,
} from "@/lib/dispatch/insights";

interface Props {
  transfers: Transfer[];
  conflicts: Map<string, Transfer>;
  showDate: boolean;
  getDriverName: (id: string) => string;
  getVehicleName: (id: string) => string;
  getDriverPhone?: (id: string) => string;
  onEdit?: (transfer: Transfer) => void;
  onAssignDriver?: (transferId: string, driverId: string) => Promise<void>;
  onAssignVehicle?: (transferId: string, vehicleId: string) => Promise<void>;
}

const dateLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

function formatDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return dateLabel.format(new Date(y, m - 1, d));
}

/**
 * The day's transfers as one scannable list.
 * Click a row to open the full card with every action
 * (assign, WhatsApp, PDFs, guest confirmation, edit).
 */
export default function RunSheet({
  transfers,
  conflicts,
  showDate,
  getDriverName,
  getVehicleName,
  getDriverPhone,
  onEdit,
  onAssignDriver,
  onAssignVehicle,
}: Props) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (transfers.length === 0) {
    return (
      <div className="px-6 py-12 text-center text-sm text-slate-500">
        No transfers for this period.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-200">
      <li
        aria-hidden="true"
        className="hidden grid-cols-[88px_minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_132px_24px] gap-4 bg-slate-50 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 md:grid"
      >
        <span>Time</span>
        <span>Route</span>
        <span>Guest</span>
        <span>Driver · vehicle</span>
        <span>Status</span>
        <span />
      </li>

      {transfers.map((t) => {
        const open = openId === t.id;
        const conflict = conflicts.get(t.id);
        const missingDriver = needsDriver(t);
        const done = !isOpen(t);

        const rowTone = conflict
          ? "bg-red-50/60"
          : missingDriver
          ? "bg-attention-soft/60"
          : "";

        return (
          <li key={t.id} className={rowTone}>
            <button
              type="button"
              onClick={() => setOpenId(open ? null : t.id)}
              aria-expanded={open}
              className={`grid w-full grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 text-left transition hover:bg-slate-50 md:grid-cols-[88px_minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_132px_24px] ${
                done ? "text-slate-500" : "text-slate-900"
              }`}
            >
              {/* Time */}
              <span className="row-span-2 md:row-span-1">
                <span className="block font-heading text-lg font-semibold tabular">
                  {hhmm(t.time)}
                </span>
                {showDate && t.date && (
                  <span className="block text-xs text-slate-500">
                    {formatDate(t.date)}
                  </span>
                )}
              </span>

              {/* Route */}
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {t.pickup || "–"} → {t.destination || "–"}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {t.transferType}
                  {t.flight ? ` · flight ${t.flight}` : ""}
                  {t.transferNumber ? ` · ${t.transferNumber}` : ""}
                </span>
              </span>

              {/* Status (mobile: top right) */}
              <span className="justify-self-end md:hidden">
                <StatusBadge status={t.status} />
              </span>

              {/* Guest */}
              <span className="col-start-2 min-w-0 md:col-start-auto">
                <span className="block truncate">{t.clientName || "–"}</span>
                <span className="block text-xs text-slate-500">
                  {pax(t)} pax
                  {t.babySeats ? ` · ${t.babySeats} baby seat` : ""}
                  {t.childSeats ? ` · ${t.childSeats} child seat` : ""}
                  {t.boosterSeats ? ` · ${t.boosterSeats} booster` : ""}
                </span>
              </span>

              {/* Driver · vehicle */}
              <span className="col-start-2 min-w-0 md:col-start-auto">
                {missingDriver ? (
                  <span className="inline-flex items-center rounded-lg border border-dashed border-amber-500 px-2.5 py-1 text-xs font-semibold text-amber-900">
                    Needs driver
                  </span>
                ) : (
                  <>
                    <span className="block truncate">
                      {getDriverName(t.driverId) || t.driver || "–"}
                    </span>
                    <span
                      className={`block truncate text-xs ${
                        conflict
                          ? "font-semibold text-red-700"
                          : "text-slate-500"
                      }`}
                    >
                      {conflict
                        ? `Clashes with ${hhmm(conflict.time)} job`
                        : getVehicleName(t.vehicleId) ||
                          t.vehicle ||
                          "No vehicle"}
                    </span>
                  </>
                )}
              </span>

              {/* Status (desktop) */}
              <span className="hidden md:block">
                <StatusBadge status={t.status} />
              </span>

              <ChevronDown
                aria-hidden="true"
                size={18}
                className={`hidden text-slate-400 transition md:block ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>

            {open && (
              <div className="border-t border-slate-200 bg-slate-50 p-4 md:p-5">
                <DispatchCard
                  transfer={t}
                  driverPhone={getDriverPhone?.(t.driverId) ?? ""}
                  onEdit={onEdit}
                  onAssignDriver={onAssignDriver}
                  onAssignVehicle={onAssignVehicle}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
