"use client";

import { useState, useSyncExternalStore } from "react";
import { ChevronDown, FileText, MessageCircle, Navigation, Phone, Receipt } from "lucide-react";

import StatusBadge from "@/components/ui/StatusBadge";
import { hhmm } from "@/lib/dispatch/insights";
import {
  startTracking,
  stopTracking,
  trackedTransferId,
} from "@/lib/tracking/client";

function subscribeTracking(onChange: () => void) {
  window.addEventListener("nautilus-tracking", onChange);
  return () => window.removeEventListener("nautilus-tracking", onChange);
}

import { Transfer } from "@/types/transfer";
import { googleMapsUrl } from "@/lib/helpers/maps";
import { guestWhatsAppUrl } from "@/lib/helpers/whatsapp";

import {
  completeTransfer,
  updateTransferStatus,
} from "@/services/transfers";

import { generateTransferOrderPDF } from "@/components/transfers/TransferOrderPDF";
import { generatePaymentReceiptPDF } from "@/components/transfers/PaymentReceiptPDF";

interface Props {
  transfer: Transfer;
  onComplete?: () => void;
  /** "hero" = big navy card for the job happening now / next. */
  variant?: "hero" | "compact";
  /** Small line above the time on the hero card, e.g. "Next · in 40 min". */
  label?: string;
}

export default function DriverTransferCard({
  transfer,
  onComplete,
  variant = "compact",
  label,
}: Props) {
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(variant === "hero");

  const [
    showCompletionForm,
    setShowCompletionForm,
  ] = useState(false);

  const [
    actualKilometers,
    setActualKilometers,
  ] = useState("");

  const [
    fuelLiters,
    setFuelLiters,
  ] = useState("");

  const [driverNote, setDriverNote] =
    useState("");


  async function startTransfer() {
    if (saving) return;

    try {
      setSaving(true);

      await updateTransferStatus(
        transfer.id,
        "In Progress"
      );

      // Share location with dispatch while the transfer runs.
      await startTracking(transfer.id).catch(() => false);

      onComplete?.();
    } catch (err) {
      console.error(err);
      alert("Failed to start transfer.");
    } finally {
      setSaving(false);
    }
  }

  function openCompletionForm() {
    setShowCompletionForm(true);
  }

  function cancelCompletion() {
    if (saving) return;

    setShowCompletionForm(false);
  }

  async function handleCompleteTransfer() {
    if (saving) return;

    try {
      setSaving(true);

      const kilometers =
        actualKilometers.trim() === ""
          ? null
          : Number(actualKilometers);

      const fuel =
        fuelLiters.trim() === ""
          ? null
          : Number(fuelLiters);

      if (
        kilometers !== null &&
        (!Number.isFinite(kilometers) ||
          kilometers < 0)
      ) {
        alert(
          "Please enter a valid kilometer value."
        );

        setSaving(false);
        return;
      }

      if (
        fuel !== null &&
        (!Number.isFinite(fuel) ||
          fuel < 0)
      ) {
        alert(
          "Please enter a valid fuel amount."
        );

        setSaving(false);
        return;
      }

      await completeTransfer(
        transfer.id,
        kilometers,
        driverNote.trim(),
        fuel,
        null
      );

      await stopTracking().catch(() => {});

      setShowCompletionForm(false);
      setActualKilometers("");
      setFuelLiters("");
      setDriverNote("");

      onComplete?.();
    } catch (err) {
      console.error(err);
      alert("Failed to complete transfer.");
    } finally {
      setSaving(false);
    }
  }

  function handleTransferOrder() {
    try {
      generateTransferOrderPDF(transfer);
    } catch (error) {
      console.error(
        "Transfer Order PDF error:",
        error
      );

      alert(
        "Failed to generate Transfer Order."
      );
    }
  }

  function handlePaymentReceipt() {
    try {
      generatePaymentReceiptPDF(transfer);
    } catch (error) {
      console.error(
        "Payment Receipt PDF error:",
        error
      );

      alert(
        "Failed to generate Payment Receipt."
      );
    }
  }

  const hasSeats =
    transfer.childSeats > 0 ||
    transfer.babySeats > 0 ||
    transfer.boosterSeats > 0;

  const hero = variant === "hero";
  const tracking =
    useSyncExternalStore(
      subscribeTracking,
      trackedTransferId,
      () => null
    ) === transfer.id;
  const pax = (transfer.adults ?? 0) + (transfer.children ?? 0);
  const canStart =
    transfer.status === "Assigned" || transfer.status === "Confirmed";
  const inProgress = transfer.status === "In Progress";
  const done =
    transfer.status === "Completed" || transfer.status === "Cancelled";

  const c = hero
    ? {
        card: "rounded-3xl bg-navy p-5 text-white",
        muted: "text-slate-300",
        chip: "bg-navy-soft text-white",
        action: "bg-navy-soft text-white hover:bg-white/15",
        ghost: "text-slate-200 hover:bg-white/10",
        panel: "bg-navy-soft",
        input: "border-white/20 bg-white text-slate-900",
      }
    : {
        card: "rounded-2xl border border-slate-200 bg-white p-4 text-slate-900",
        muted: "text-slate-500",
        chip: "bg-slate-100 text-slate-700",
        action: "bg-slate-100 text-slate-900 hover:bg-slate-200",
        ghost: "text-slate-600 hover:bg-slate-100",
        panel: "bg-slate-50",
        input: "border-slate-300 bg-white text-slate-900",
      };

  /* Collapsed row for later / finished jobs */
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex w-full items-center gap-4 rounded-2xl border bg-white px-4 py-3.5 text-left transition hover:bg-slate-50 ${
          done ? "border-slate-200 opacity-75" : "border-slate-200"
        }`}
      >
        <span className="w-14 shrink-0 font-heading text-xl font-semibold tabular text-slate-900">
          {hhmm(transfer.time)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900">
            {transfer.pickup} → {transfer.destination}
          </span>
          <span className="block truncate text-xs text-slate-500">
            {transfer.transferType} · {pax} pax
            {transfer.vehicle ? ` · ${transfer.vehicle}` : ""}
          </span>
        </span>
        <StatusBadge status={transfer.status} />
      </button>
    );
  }

  return (
    <section className={c.card}>
      {/* Top line */}
      <div className="flex items-center justify-between gap-3">
        <span
          className={`text-xs font-semibold uppercase tracking-wider ${
            hero ? "text-teal-300" : "text-slate-500"
          }`}
        >
          {label ?? transfer.transferType}
        </span>
        <div className="flex items-center gap-2">
          {hero && (
            <span className={`rounded-full px-2.5 py-1 text-xs ${c.chip}`}>
              {transfer.transferType}
            </span>
          )}
          <StatusBadge status={transfer.status} />
        </div>
      </div>

      {/* Time */}
      <div className="mt-1 font-heading text-5xl font-bold leading-tight tabular">
        {hhmm(transfer.time)}
      </div>

      {/* Route */}
      <div className="mt-3 space-y-2 text-base">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full border-2 ${
              hero ? "border-teal-300" : "border-brand"
            }`}
          />
          <span className="font-semibold">{transfer.pickup || "–"}</span>
        </div>
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm ${
              hero ? "bg-teal-300" : "bg-brand"
            }`}
          />
          <span>
            {transfer.destination || "–"}
            {transfer.flight && (
              <span className={c.muted}> · flight {transfer.flight}</span>
            )}
          </span>
        </div>
      </div>

      {/* Chips */}
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
        <span className={`rounded-lg px-2.5 py-1.5 ${c.chip}`}>
          {pax} pax
          {transfer.children > 0 ? ` (${transfer.children} child)` : ""}
        </span>
        {transfer.babySeats > 0 && (
          <span className={`rounded-lg px-2.5 py-1.5 ${c.chip}`}>
            {transfer.babySeats} baby seat
          </span>
        )}
        {transfer.childSeats > 0 && (
          <span className={`rounded-lg px-2.5 py-1.5 ${c.chip}`}>
            {transfer.childSeats} child seat
          </span>
        )}
        {transfer.boosterSeats > 0 && (
          <span className={`rounded-lg px-2.5 py-1.5 ${c.chip}`}>
            {transfer.boosterSeats} booster
          </span>
        )}
        <span className={`rounded-lg px-2.5 py-1.5 ${c.chip}`}>
          {transfer.paymentMethod || "Cash"} €
          {Number(transfer.price || 0).toFixed(2)}
        </span>
        {transfer.vehicle && (
          <span className={`rounded-lg px-2.5 py-1.5 ${c.chip}`}>
            {transfer.vehicle}
          </span>
        )}
      </div>

      {/* Guest */}
      <p className={`mt-3 text-sm ${c.muted}`}>
        Guest: <span className={hero ? "text-white" : "text-slate-900"}>{transfer.clientName || "–"}</span>
        {transfer.phone ? ` · ${transfer.phone}` : ""}
      </p>
      {transfer.notes && (
        <p className={`mt-1 text-sm ${c.muted}`}>Note: {transfer.notes}</p>
      )}

      {inProgress && (
        <p
          className={`mt-3 flex items-center gap-2 text-xs font-medium ${
            tracking ? (hero ? "text-teal-300" : "text-brand") : c.muted
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              tracking ? "animate-pulse bg-teal-400" : "bg-slate-400"
            }`}
          />
          {tracking
            ? "Location shared with dispatch"
            : "Location not shared — open the Nautilus app"}
        </p>
      )}

      {/* Quick actions */}
      {!done && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          <a
            href={googleMapsUrl(transfer.pickup, transfer.destination)}
            target="_blank"
            rel="noreferrer"
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold ${c.action}`}
          >
            <Navigation size={18} aria-hidden="true" />
            Navigate
          </a>
          {transfer.phone ? (
            <>
              <a
                href={guestWhatsAppUrl(transfer)}
                target="_blank"
                rel="noreferrer"
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold ${c.action}`}
              >
                <MessageCircle size={18} aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={`tel:${transfer.phone}`}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold ${c.action}`}
              >
                <Phone size={18} aria-hidden="true" />
                Call
              </a>
            </>
          ) : (
            <span className={`col-span-2 flex min-h-12 items-center justify-center rounded-xl text-xs ${c.muted} ${c.panel}`}>
              No guest phone
            </span>
          )}
        </div>
      )}

      {/* Main action */}
      {canStart && !showCompletionForm && (
        <button
          type="button"
          onClick={startTransfer}
          disabled={saving}
          className="mt-3 min-h-14 w-full rounded-xl bg-brand text-base font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
        >
          {saving ? "Starting…" : "Start transfer"}
        </button>
      )}

      {inProgress && !showCompletionForm && (
        <button
          type="button"
          onClick={openCompletionForm}
          className="mt-3 min-h-14 w-full rounded-xl bg-emerald-600 text-base font-bold text-white transition hover:bg-emerald-700"
        >
          Complete transfer
        </button>
      )}

      {/* Completion form */}
      {showCompletionForm && (
        <div className={`mt-4 space-y-3 rounded-2xl p-4 ${c.panel}`}>
          <div className="font-heading text-base font-semibold">
            Finish this transfer
          </div>
          <label className="block text-sm font-medium">
            Real kilometres
            <input
              type="number"
              inputMode="decimal"
              value={actualKilometers}
              onChange={(e) => setActualKilometers(e.target.value)}
              placeholder="e.g. 125430"
              className={`mt-1 h-12 w-full rounded-xl border px-3 text-base ${c.input}`}
            />
          </label>
          <label className="block text-sm font-medium">
            Fuel (litres)
            <input
              type="number"
              inputMode="decimal"
              value={fuelLiters}
              onChange={(e) => setFuelLiters(e.target.value)}
              placeholder="e.g. 42.5"
              className={`mt-1 h-12 w-full rounded-xl border px-3 text-base ${c.input}`}
            />
          </label>
          <label className="block text-sm font-medium">
            Note
            <textarea
              value={driverNote}
              onChange={(e) => setDriverNote(e.target.value)}
              placeholder="Optional note..."
              rows={2}
              className={`mt-1 w-full rounded-xl border px-3 py-2 text-base ${c.input}`}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={cancelCompletion}
              disabled={saving}
              className={`min-h-12 rounded-xl text-sm font-semibold ${c.action}`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCompleteTransfer}
              disabled={saving}
              className="min-h-12 rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save & complete"}
            </button>
          </div>
        </div>
      )}

      {/* Documents + details */}
      <div className="mt-3 flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={handleTransferOrder}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium ${c.ghost}`}
        >
          <FileText size={16} aria-hidden="true" />
          Transfer order
        </button>
        <button
          type="button"
          onClick={handlePaymentReceipt}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium ${c.ghost}`}
        >
          <Receipt size={16} aria-hidden="true" />
          Receipt
        </button>
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className={`ml-auto inline-flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-medium ${c.ghost}`}
        >
          Details
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`transition ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {expanded && (
        <dl className={`mt-2 grid grid-cols-2 gap-3 rounded-2xl p-4 text-sm ${c.panel}`}>
          <div>
            <dt className={c.muted}>Transfer no.</dt>
            <dd className="font-semibold">{transfer.transferNumber || "–"}</dd>
          </div>
          <div>
            <dt className={c.muted}>Partner</dt>
            <dd className="font-semibold">
              {transfer.partnerId ? transfer.partner || "Partner" : "Direct"}
            </dd>
          </div>
          <div>
            <dt className={c.muted}>Adults / children</dt>
            <dd className="font-semibold">
              {transfer.adults} / {transfer.children}
            </dd>
          </div>
          {hasSeats && (
            <div>
              <dt className={c.muted}>Seats</dt>
              <dd className="font-semibold">
                {[
                  transfer.babySeats && `${transfer.babySeats} baby`,
                  transfer.childSeats && `${transfer.childSeats} child`,
                  transfer.boosterSeats && `${transfer.boosterSeats} booster`,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </dd>
            </div>
          )}
        </dl>
      )}

      {!hero && (
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-2 min-h-11 w-full rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-50"
        >
          Close
        </button>
      )}
    </section>
  );
}
