import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { STATUS_TONE } from "@/lib/mentorship/constants";

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-ink/10 bg-white", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/8 px-5 py-4">
          <div>
            {title && <h2 className="text-base font-bold tracking-[-0.01em] text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-ink/55">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-bold tracking-[0.16em] text-crimson uppercase">{eyebrow}</p>
        )}
        <h1 className="mt-1 text-[clamp(1.5rem,3vw,2.1rem)] font-extrabold tracking-[-0.025em] text-ink">
          {title}
        </h1>
        <span className="mt-3 block h-[3px] w-14 bg-gold" />
        {description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/60">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "light",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "light" | "dark" | "gold";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-5",
        tone === "dark" && "border-white/10 bg-ink text-white",
        tone === "gold" && "border-gold/40 bg-gold/10",
        tone === "light" && "border-ink/10 bg-white",
      )}
    >
      <p
        className={cn(
          "text-[11px] font-bold tracking-[0.14em] uppercase",
          tone === "dark" ? "text-white/55" : "text-ink/45",
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          "mt-2 text-[2rem] leading-none font-extrabold tracking-[-0.03em] tabular-nums",
          tone === "dark" ? "text-white" : "text-ink",
        )}
      >
        {value}
      </p>
      {hint && (
        <p className={cn("mt-2 text-xs", tone === "dark" ? "text-white/55" : "text-ink/50")}>{hint}</p>
      )}
    </div>
  );
}

const tones = {
  green: "bg-[#2f9e5b]/12 text-[#256e42]",
  amber: "bg-gold/18 text-[#7d5f10]",
  red: "bg-crimson/10 text-crimson",
  grey: "bg-ink/8 text-ink/60",
  gold: "bg-gold/15 text-[#7d5f10]",
  ink: "bg-ink text-white",
} as const;

export type Tone = keyof typeof tones;

export function Pill({
  tone = "grey",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone = (STATUS_TONE as Record<string, Tone>)[status] ?? "grey";
  return <Pill tone={tone}>{status.replace(/_/g, " ")}</Pill>;
}

export function Progress({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between text-sm">
        {label && <span className="font-semibold text-ink/70">{label}</span>}
        <span className="font-bold text-ink tabular-nums">{pct}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full rounded-full bg-crimson" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-ink/20 bg-[#fafaf5] px-6 py-10 text-center">
      <p className="text-sm font-bold text-ink">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-ink/55">{children}</div>}
    </div>
  );
}

/** Every score in this module is developmental; never an official assessment. */
export function InternalMetricNote({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs leading-relaxed text-ink/45", className)}>
      Internal learning metric. These mentor ratings support practice and development only — they are
      not official SSB or psychologist scores and do not predict recommendation.
    </p>
  );
}

export function ActionLink({
  href,
  children,
  variant = "primary",
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "outline" | "quiet";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors",
        variant === "primary" && "bg-crimson text-white hover:bg-crimson-shape",
        variant === "outline" && "border border-ink/20 text-ink hover:bg-ink/5",
        variant === "quiet" && "text-crimson hover:bg-crimson/5",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-xs font-bold tracking-[0.08em] text-ink/55 uppercase">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs text-ink/45">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "h-11 w-full rounded-lg border border-ink/15 bg-white px-3 text-sm text-ink placeholder:text-ink/35 focus:border-crimson focus:outline-none focus:ring-2 focus:ring-crimson/15";

export const textareaClass =
  "w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink/35 focus:border-crimson focus:outline-none focus:ring-2 focus:ring-crimson/15";

export const submitClass =
  "inline-flex h-11 items-center justify-center rounded-lg bg-crimson px-5 text-sm font-semibold text-white transition-colors hover:bg-crimson-shape disabled:opacity-60";
