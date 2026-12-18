"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import DriverLayout from "@/components/layout/DriverLayout";
import DriverHeader from "@/components/driver/DriverHeader";
import DriverTransferCard from "@/components/driver/DriverTransferCard";

import { createClient } from "@/lib/supabase/client";
import { getDriverByEmail } from "@/services/drivers";
import { getDriverTransfers } from "@/services/transfers";

import { Transfer } from "@/types/transfer";
import { addDaysToKey, toDateKey } from "@/lib/dates";
import { syncTracking } from "@/lib/tracking/client";

export default function DriverPage() {
  const [loading, setLoading] = useState(true);
  const [driverName, setDriverName] = useState("");
  const [transfers, setTransfers] = useState<Transfer[]>([]);

  const [selectedDate, setSelectedDate] = useState(
    toDateKey()
  );

  const loadTransfers = useCallback(
    async (date: string = selectedDate) => {
      try {
        setLoading(true);

        const supabase = createClient();

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user?.email) return;

        const driver = await getDriverByEmail(user.email);

        if (!driver) return;

        setDriverName(driver.name);

        const data = await getDriverTransfers(
          driver.id,
          date
        );

        data.sort((a, b) =>
          a.time.localeCompare(b.time)
        );

        setTransfers(data);

        // Resume / stop location sharing to match today's jobs.
        if (date === toDateKey()) {
          const running = data.find((t) => t.status === "In Progress");
          void syncTracking(running?.id ?? null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [selectedDate]
  );

  useEffect(() => {
    const supabase = createClient();

    void loadTransfers(selectedDate);

    const channel = supabase
      .channel("driver-transfers")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "transfers",
        },
        () => {
          void loadTransfers(selectedDate);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadTransfers, selectedDate]);

  function selectDate(date: string) {
    setSelectedDate(date);
    void loadTransfers(date);
  }

  const today = toDateKey();
  const tomorrow = addDaysToKey(today, 1);

  const active = useMemo(
    () => transfers.filter((t) => t.status !== "Cancelled"),
    [transfers]
  );

  const done = useMemo(
    () => active.filter((t) => t.status === "Completed"),
    [active]
  );

  const open = useMemo(
    () => active.filter((t) => t.status !== "Completed"),
    [active]
  );

  // The job happening now, otherwise the next one.
  const heroTransfer =
    open.find((t) => t.status === "In Progress") ?? open[0] ?? null;

  const later = open.filter((t) => t.id !== heroTransfer?.id);

  const heroLabel = (() => {
    if (!heroTransfer) return undefined;
    if (heroTransfer.status === "In Progress") return "Now";
    if (heroTransfer.date !== today) return "First job";
    const [h, m] = heroTransfer.time.split(":").map(Number);
    const [nh, nm] = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Zagreb",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .format(new Date())
      .split(":")
      .map(Number);
    const mins = h * 60 + m - (nh * 60 + nm);
    if (mins < 0) return "Next · running late";
    if (mins < 60) return `Next · in ${mins} min`;
    return `Next · in ${Math.floor(mins / 60)} h ${mins % 60} min`;
  })();

  const dateLabel = (() => {
    if (selectedDate === today) return "Today";
    if (selectedDate === tomorrow) return "Tomorrow";
    const [y, mo, d] = selectedDate.split("-").map(Number);
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(new Date(y, mo - 1, d));
  })();

  const chip = (activeChip: boolean) =>
    `min-h-11 rounded-full px-4 text-sm font-semibold transition ${
      activeChip
        ? "bg-navy text-white"
        : "border border-slate-200 bg-white text-slate-700"
    }`;

  return (
    <DriverLayout>
      <div className="space-y-5">
        <DriverHeader
          name={driverName}
          remaining={open.length}
          completed={done.length}
          dateLabel={dateLabel}
        />

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => selectDate(today)} className={chip(selectedDate === today)}>
            Today
          </button>
          <button type="button" onClick={() => selectDate(tomorrow)} className={chip(selectedDate === tomorrow)}>
            Tomorrow
          </button>
          <label className="ml-auto">
            <span className="sr-only">Pick a date</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && selectDate(e.target.value)}
              className="min-h-11 rounded-full border border-slate-200 bg-white px-3 text-sm text-slate-700"
            />
          </label>
        </div>

        {loading && transfers.length === 0 && (
          <div className="rounded-3xl bg-white p-10 text-center text-slate-500">
            Loading…
          </div>
        )}

        {!loading && active.length === 0 && (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="font-heading text-xl font-semibold text-slate-900">
              No transfers
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Nothing scheduled for {dateLabel.toLowerCase()}.
            </p>
          </div>
        )}

        {heroTransfer && (
          <DriverTransferCard
            key={`hero-${heroTransfer.id}`}
            transfer={heroTransfer}
            variant="hero"
            label={heroLabel}
            onComplete={() => loadTransfers(selectedDate)}
          />
        )}

        {later.length > 0 && (
          <section className="space-y-2">
            <h2 className="px-1 text-sm font-semibold text-slate-500">
              Later
            </h2>
            {later.map((t) => (
              <DriverTransferCard
                key={t.id}
                transfer={t}
                onComplete={() => loadTransfers(selectedDate)}
              />
            ))}
          </section>
        )}

        {done.length > 0 && (
          <section className="space-y-2">
            <h2 className="px-1 text-sm font-semibold text-slate-500">
              Done
            </h2>
            {done.map((t) => (
              <DriverTransferCard key={t.id} transfer={t} />
            ))}
          </section>
        )}
      </div>
    </DriverLayout>
  );
}
