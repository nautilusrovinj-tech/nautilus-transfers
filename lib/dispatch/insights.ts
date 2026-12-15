import { Transfer } from "@/types/transfer";
import { checkDriverConflict } from "@/lib/dispatch/conflicts";

/** Statuses that still need work from dispatch. */
export function isOpen(t: Transfer) {
  return t.status !== "Cancelled" && t.status !== "Completed";
}

export function needsDriver(t: Transfer) {
  return isOpen(t) && !t.driverId;
}

export function hhmm(time: string | null | undefined) {
  if (!time) return "–";
  const [h, m] = time.split(":");
  return m !== undefined ? `${h}:${m}` : time;
}

export function pax(t: Transfer) {
  return (t.adults ?? 0) + (t.children ?? 0);
}

/** Map of transfer id -> the transfer it clashes with (same driver < 60 min apart). */
export function findDriverConflicts(transfers: Transfer[]) {
  const conflicts = new Map<string, Transfer>();

  for (const t of transfers) {
    if (!isOpen(t) || !t.driverId || !t.date || !t.time) continue;

    const clash = checkDriverConflict(transfers, t.id, t.driverId, t.date, t.time);

    if (clash) conflicts.set(t.id, clash);
  }

  return conflicts;
}

/** Guests who have not had a WhatsApp or email confirmation yet. */
export function guestNotConfirmed(t: Transfer) {
  return (
    isOpen(t) &&
    t.status !== "New" &&
    !t.guestWhatsappSent &&
    !t.guestEmailSent &&
    !!(t.phone || t.email)
  );
}
