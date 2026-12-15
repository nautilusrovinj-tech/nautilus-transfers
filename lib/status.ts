/**
 * One place for transfer status colours, used by every badge in the app.
 * Light backgrounds with dark text (WCAG AA contrast).
 */
export const STATUS_STYLES: Record<string, string> = {
  New: "bg-amber-100 text-amber-900 ring-amber-200",
  Confirmed: "bg-blue-50 text-blue-800 ring-blue-200",
  Assigned: "bg-teal-50 text-teal-800 ring-teal-200",
  "In Progress": "bg-indigo-50 text-indigo-800 ring-indigo-200",
  Completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Cancelled: "bg-red-50 text-red-800 ring-red-200",
};

const FALLBACK = "bg-slate-100 text-slate-700 ring-slate-200";

/** Tailwind classes for a status badge. */
export function statusBadgeClass(status: string | null | undefined): string {
  return (status && STATUS_STYLES[status]) || FALLBACK;
}

/** Colour of the small dot shown before the status label. */
export const STATUS_DOTS: Record<string, string> = {
  New: "bg-amber-500",
  Confirmed: "bg-blue-600",
  Assigned: "bg-teal-600",
  "In Progress": "bg-indigo-600",
  Completed: "bg-emerald-600",
  Cancelled: "bg-red-600",
};
