"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search, Send } from "lucide-react";

import AppLayout from "@/components/layout/AppLayout";
import DateRangeFilter from "@/components/ui/DateRangeFilter";
import DispatchBoard from "@/components/dispatch/DispatchBoard";
import DispatchSummary from "@/components/dispatch/DispatchSummary";
import RunSheet from "@/components/dispatch/RunSheet";
import NeedsAttention from "@/components/dispatch/NeedsAttention";
import DriverLoad from "@/components/dispatch/DriverLoad";
import LiveMap from "@/components/dispatch/LiveMap";
import TransferDialog from "@/components/transfers/TransferDialog";

import { useTransfers } from "@/hooks/useTransfers";
import { useLookups } from "@/hooks/useLookups";

import { Transfer } from "@/types/transfer";
import { addDaysToKey, toDateKey } from "@/lib/dates";
import { findDriverConflicts } from "@/lib/dispatch/insights";

const STATUSES = [
  "All",
  "New",
  "Confirmed",
  "Assigned",
  "In Progress",
  "Completed",
  "Cancelled",
] as const;

const dayLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

function labelFor(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return dayLabel.format(new Date(y, m - 1, d));
}

function isPartnerRequest(t: Transfer) {
  return t.status === "New" && !!t.partnerId;
}

export default function DispatchPage() {
  const {
    transfers,
    saveTransfer,
    removeTransfer,
    updateDriver,
    updateVehicle,
  } = useTransfers();

  const {
    getDriverPhone,
    getDriverName,
    getVehicleName,
    getPartnerName,
  } = useLookups();

  const today = toDateKey();

  const [editingTransfer, setEditingTransfer] =
    useState<Transfer | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [showRange, setShowRange] = useState(false);
  const [sendingNotifications, setSendingNotifications] = useState(false);
  const [notificationResult, setNotificationResult] =
    useState<string | null>(null);

  const singleDay = fromDate === toDate;

  function shiftDay(days: number) {
    const next = addDaysToKey(fromDate, days);
    setFromDate(next);
    setToDate(next);
  }

  function goToday() {
    setFromDate(today);
    setToDate(today);
  }

  /* Date range + search (status filter applied afterwards, so chips can show counts). */
  const inPeriod = useMemo(() => {
    const value = search.trim().toLowerCase();

    return transfers.filter((t) => {
      // New partner requests stay visible whatever the dates.
      if (!isPartnerRequest(t)) {
        if ((fromDate && t.date < fromDate) || (toDate && t.date > toDate)) {
          return false;
        }
      }

      if (!value) return true;

      return [
        t.transferNumber,
        t.clientName,
        t.phone,
        t.flight,
        t.pickup,
        t.destination,
        getDriverName(t.driverId),
        getVehicleName(t.vehicleId),
        getPartnerName(t.partnerId),
      ]
        .join(" ")
        .toLowerCase()
        .includes(value);
    });
  }, [transfers, search, fromDate, toDate, getDriverName, getVehicleName, getPartnerName]);

  const filteredTransfers = useMemo(
    () =>
      inPeriod.filter(
        (t) =>
          isPartnerRequest(t) ||
          statusFilter === "All" ||
          t.status === statusFilter
      ),
    [inPeriod, statusFilter]
  );

  const periodTransfers = useMemo(
    () => inPeriod.filter((t) => !isPartnerRequest(t)),
    [inPeriod]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: periodTransfers.length };
    for (const t of periodTransfers) {
      counts[t.status] = (counts[t.status] ?? 0) + 1;
    }
    return counts;
  }, [periodTransfers]);

  const conflicts = useMemo(
    () => findDriverConflicts(periodTransfers),
    [periodTransfers]
  );

  const inProgress = useMemo(
    () => transfers.filter((t) => t.status === "In Progress"),
    [transfers]
  );

  const partnerRequestCount = inPeriod.filter(isPartnerRequest).length;

  const driverSchedule = useMemo(() => {
    const grouped = new Map<string, Transfer[]>();

    periodTransfers.forEach((t) => {
      if (!t.driverId || t.status === "Cancelled") return;
      const list = grouped.get(t.driverId) ?? [];
      list.push(t);
      grouped.set(t.driverId, list);
    });

    return Array.from(grouped.entries())
      .map(([driverId, list]) => ({
        driverId,
        driverName: getDriverName(driverId) || "Unknown driver",
        transfers: [...list].sort((a, b) =>
          `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
        ),
      }))
      .sort((a, b) => b.transfers.length - a.transfers.length);
  }, [periodTransfers, getDriverName]);

  async function handleSendNotifications() {
    try {
      setSendingNotifications(true);
      setNotificationResult(null);

      const response = await fetch("/api/notifications/run", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to send notifications");
      }

      const sent = data.sent?.length ?? 0;
      const reminders = data.remindersSent?.length ?? 0;
      const failed =
        (data.failed?.length ?? 0) + (data.remindersFailed?.length ?? 0);

      setNotificationResult(
        `Sent ${sent} notification(s) and ${reminders} reminder(s)${
          failed ? `, ${failed} failed` : ""
        }.`
      );
    } catch (error) {
      console.error("Manual notification error:", error);
      setNotificationResult(
        error instanceof Error
          ? `Error: ${error.message}`
          : "Error sending notifications."
      );
    } finally {
      setSendingNotifications(false);
    }
  }

  const periodTitle = singleDay
    ? fromDate === today
      ? `Today · ${labelFor(fromDate)}`
      : labelFor(fromDate)
    : `${labelFor(fromDate)} – ${labelFor(toDate)}`;

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-2xl font-bold text-slate-900 md:text-3xl">
              Dispatch
            </h1>

            <div className="flex items-center rounded-xl border border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => shiftDay(-1)}
                disabled={!singleDay}
                aria-label="Previous day"
                className="flex h-11 w-11 items-center justify-center rounded-l-xl text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <span className="min-w-32 px-1 text-center text-sm font-semibold text-slate-900">
                {periodTitle}
              </span>
              <button
                type="button"
                onClick={() => shiftDay(1)}
                disabled={!singleDay}
                aria-label="Next day"
                className="flex h-11 w-11 items-center justify-center rounded-r-xl text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>

            {!(singleDay && fromDate === today) && (
              <button
                type="button"
                onClick={goToday}
                className="h-11 rounded-xl px-3 text-sm font-semibold text-brand hover:bg-brand-soft"
              >
                Today
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowRange((v) => !v)}
              aria-expanded={showRange}
              className="h-11 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-white"
            >
              Date range
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex h-11 w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 sm:w-72">
              <Search size={16} aria-hidden="true" className="text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Guest, flight, place, TR-number"
                aria-label="Search transfers"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </label>

            <button
              type="button"
              onClick={handleSendNotifications}
              disabled={sendingNotifications}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={16} aria-hidden="true" />
              {sendingNotifications ? "Sending…" : "Notify drivers"}
            </button>

            <TransferDialog onSave={saveTransfer} />
          </div>
        </div>

        {showRange && (
          <DateRangeFilter
            from={fromDate}
            to={toDate}
            onFromChange={setFromDate}
            onToChange={setToDate}
          />
        )}

        {notificationResult && (
          <div
            role="status"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
          >
            {notificationResult}
          </div>
        )}

        <DispatchSummary transfers={periodTransfers} />

        {inProgress.length > 0 && (
          <LiveMap transfers={inProgress} getDriverName={getDriverName} />
        )}

        <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
          {/* Run sheet */}
          <div className="min-w-0 flex-1 space-y-5">
            <DispatchBoard
              transfers={filteredTransfers}
              renderList={(list) => (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                    <h2 className="font-heading text-base font-semibold text-slate-900">
                      Run sheet
                    </h2>
                    <div
                      role="group"
                      aria-label="Filter by status"
                      className="flex flex-wrap gap-1.5"
                    >
                      {STATUSES.filter(
                        (s) => s === "All" || statusCounts[s]
                      ).map((s) => {
                        const active = statusFilter === s;
                        return (
                          <button
                            key={s}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setStatusFilter(s)}
                            className={`h-8 rounded-full px-3 text-xs font-semibold transition ${
                              active
                                ? "bg-navy text-white"
                                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {s}{" "}
                            <span className={active ? "text-slate-300" : "text-slate-500"}>
                              {statusCounts[s] ?? 0}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <RunSheet
                    transfers={list}
                    conflicts={conflicts}
                    showDate={!singleDay}
                    getDriverName={getDriverName}
                    getVehicleName={getVehicleName}
                    getDriverPhone={getDriverPhone}
                    onEdit={setEditingTransfer}
                    onAssignDriver={updateDriver}
                    onAssignVehicle={updateVehicle}
                  />
                </section>
              )}
            />
          </div>

          {/* Side panel */}
          <aside className="flex w-full flex-col gap-5 xl:w-80 xl:shrink-0">
            <NeedsAttention
              transfers={periodTransfers}
              partnerRequests={partnerRequestCount}
              conflicts={conflicts}
            />
            <DriverLoad schedule={driverSchedule} />
          </aside>
        </div>

        <TransferDialog
          transfer={editingTransfer}
          onSave={saveTransfer}
          onDelete={removeTransfer}
          hideTrigger
        />
      </div>
    </AppLayout>
  );
}
