import { cn } from "@/lib/utils";
import { STATUS_DOTS, statusBadgeClass } from "@/lib/status";

interface Props {
  status: string | null | undefined;
  className?: string;
}

/** The one status badge used across the app. */
export default function StatusBadge({ status, className }: Props) {
  const label = status || "Unknown";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        statusBadgeClass(status),
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          (status && STATUS_DOTS[status]) || "bg-slate-500"
        )}
      />
      {label}
    </span>
  );
}
