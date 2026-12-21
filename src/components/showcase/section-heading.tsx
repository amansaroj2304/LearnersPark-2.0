import { cn } from "@/lib/utils";

export function SectionHeading({
  id,
  eyebrow,
  title,
  subtitle,
  tone = "dark",
  className,
}: {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  const light = tone === "light";
  return (
    <div className={cn("max-w-3xl", className)}>
      <div className="flex items-center gap-4">
        <span aria-hidden className="h-[2px] w-10 shrink-0 bg-gold sm:w-14" />
        <p className={cn("text-[0.7rem] font-semibold tracking-[0.25em] uppercase sm:text-xs", light ? "text-ink/70" : "text-gold")}>
          {eyebrow}
        </p>
      </div>
      <h2
        id={id}
        className={cn(
          "mt-4 text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.1] font-extrabold tracking-[-0.03em]",
          light ? "text-ink" : "text-white",
        )}
      >
        {title}
      </h2>
      <p className={cn("mt-4 text-base sm:text-lg", light ? "text-ink/65" : "text-white/65")}>{subtitle}</p>
    </div>
  );
}
