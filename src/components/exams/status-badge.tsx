import { Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_LABEL, type ExamStatus } from "@/lib/exams/types";

/**
 * Premium COMING SOON badge. Status is always communicated by its text label
 * as well as colour (gold), so it stays clear for colour-blind visitors and
 * screen readers.
 */
export function ExaminationStatusBadge({
  status,
  launch,
  className,
  size = "md",
}: {
  status: ExamStatus;
  /** Approved, admin-set launch date label — omitted unless configured. */
  launch?: string | null;
  className?: string;
  size?: "sm" | "md";
}) {
  const small = size === "sm";
  if (status === "coming_soon") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-gold/70 bg-ink/85 font-bold tracking-[0.14em] text-gold uppercase shadow-[0_6px_18px_-8px_rgba(0,0,0,0.7)] backdrop-blur-sm",
          small ? "px-2.5 py-1 text-[0.6rem]" : "px-3.5 py-1.5 text-[0.68rem]",
          className,
        )}
      >
        <Clock3 className={small ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={2.4} aria-hidden="true" />
        <span>{STATUS_LABEL.coming_soon}</span>
        {launch && <span className="font-semibold tracking-normal text-white/75 normal-case">· {launch}</span>}
      </span>
    );
  }
  if (status === "active") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full bg-[#2f9e5b] px-3 py-1 text-[0.68rem] font-bold tracking-[0.14em] text-white uppercase",
          className,
        )}
      >
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
        {STATUS_LABEL.active}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex rounded-full bg-ink/70 px-3 py-1 text-[0.68rem] font-bold tracking-[0.14em] text-white/80 uppercase", className)}>
      {STATUS_LABEL.disabled}
    </span>
  );
}
