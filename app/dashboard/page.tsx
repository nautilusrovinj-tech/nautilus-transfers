"use client";

import AppLayout from "@/components/layout/AppLayout";
import PageHeader from "@/components/ui/PageHeader";

import OperationsOverview from "@/components/dashboard/OperationsOverview";
import RecentTransfers from "@/components/dashboard/RecentTransfers";
import VehicleAlerts from "@/components/dashboard/VehicleAlerts";
import PriceList from "@/components/dashboard/PriceList";

import DispatchStats from "@/components/dispatch/DispatchStats";
import NextPickupCard from "@/components/dispatch/NextPickupCard";
import AttentionPanel from "@/components/dispatch/AttentionPanel";

import TransferDialog from "@/components/transfers/TransferDialog";

import { useTransfers } from "@/hooks/useTransfers";
import { toDateKey } from "@/lib/dates";

export default function DashboardPage() {
  const {
    transfers,
    loading,
    saveTransfer,
  } = useTransfers();

  if (loading) {
    return (
      <AppLayout>
        <div className="p-8 text-center">
          Loading...
        </div>
      </AppLayout>
    );
  }

  /*
   * Dashboard statistics are based only on
   * transfers operated by Nautilus drivers.
   */
  const nautilusTransfers =
    transfers.filter(
      (t) => t.isNautilusDriver
    );

  const today =
    toDateKey();

  const todayTransfers =
    nautilusTransfers.filter(
      (t) => t.date === today
    );

  const nextPickup =
    [...todayTransfers].sort(
      (a, b) =>
        a.time.localeCompare(
          b.time
        )
    )[0];

  const revenue =
    todayTransfers.reduce(
      (sum, t) =>
        sum + t.price,
      0
    );

  return (
    <AppLayout>
      <div className="space-y-6">

        <PageHeader
          title="Dashboard"
          subtitle="Operations overview"
          action={
            <TransferDialog
              onSave={saveTransfer}
            />
          }
        />

        <OperationsOverview
          transfers={nautilusTransfers}
        />

        <DispatchStats
          total={
            todayTransfers.length
          }
          arrivals={
            todayTransfers.filter(
              (t) =>
                t.transferType ===
                "Arrival"
            ).length
          }
          departures={
            todayTransfers.filter(
              (t) =>
                t.transferType ===
                "Departure"
            ).length
          }
          revenue={revenue}
        />

        <VehicleAlerts />

        <div className="grid gap-6 lg:grid-cols-2">

          <NextPickupCard
            transfer={nextPickup}
            onEdit={() => {}}
          />

          <AttentionPanel
            transfers={
              todayTransfers
            }
          />

        </div>

        <RecentTransfers
          transfers={nautilusTransfers}
        />

        <PriceList />

      </div>
    </AppLayout>
  );
}