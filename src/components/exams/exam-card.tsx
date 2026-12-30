import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { bannerAlt, examBanner, launchLabel, resourceCtaLabel, type Examination } from "@/lib/exams/types";
import { ExamArt } from "./exam-art";
import { ExaminationStatusBadge } from "./status-badge";

/**
 * ExaminationCard — one premium card per written examination.
 *
 * Coming Soon: the card opens the examination's Coming Soon page and the
 * resource button is a disabled control (aria-disabled, not focusable, with
 * an explanatory title) — no broken links, no fake tests or counts.
 * Active: the same card becomes the entry point to the resources.
 */
export function ExaminationCard({
  exam,
  entry,
  className,
  style,
}: {
  exam: Examination;
  /** Per-student destination: batch dashboard, batch registration or exam page. */
  entry?: { href: string; label: string };
  className?: string;
  style?: React.CSSProperties;
}) {
  const banner = examBanner(exam);
  const launch = launchLabel(exam.launch_date);
  const active = exam.status === "active";
  const href = entry?.href ?? `/written-examination/${exam.slug}`;
  const cta = entry?.label ?? resourceCtaLabel(exam);

  return (
    <article
      style={style}
      className={cn(
        "exam-card reveal-up group relative isolate flex h-full flex-col overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-[0_24px_60px_-42px_rgba(6,21,13,0.55)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-ink/20 hover:shadow-[0_34px_70px_-38px_rgba(6,21,13,0.6)] focus-within:border-ink/20 motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      {/* Visual band */}
      <div className="relative h-40 overflow-hidden bg-[linear-gradient(135deg,#06150d_0%,#12251a_55%,#1d3324_100%)] sm:h-44">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(135deg,#fff 0 1px,transparent 1px 14px), repeating-linear-gradient(45deg,#fff 0 1px,transparent 1px 14px)",
          }}
        />
        {banner ? (
          <Image
            src={banner}
            alt={bannerAlt(exam)}
            fill
            sizes="(min-width: 1024px) 560px, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
          />
        ) : (
          <ExamArt
            slug={exam.slug}
            className="absolute top-1/2 left-1/2 h-[78%] w-auto -translate-x-1/2 -translate-y-1/2 text-gold/80 transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
          />
        )}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" />
        <ExaminationStatusBadge status={exam.status} launch={launch} className="absolute top-4 right-4" />
        <p className="absolute bottom-4 left-5 text-[0.68rem] font-bold tracking-[0.22em] text-white/70 uppercase">
          Written Examination
        </p>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-baseline gap-3">
          <h3 className="text-[1.65rem] leading-none font-extrabold tracking-[-0.02em] text-ink">
            {active ? (
              <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
                {exam.abbreviation}
              </Link>
            ) : (
              exam.abbreviation
            )}
          </h3>
          <span aria-hidden className="h-[2px] w-8 shrink-0 self-center bg-gold" />
        </div>
        <p className="mt-1.5 text-sm font-semibold text-crimson">{exam.full_name}</p>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-ink/70">{exam.intro}</p>

        {exam.focus_areas.length > 0 && (
          <div className="mt-5">
            <p className="text-[0.65rem] font-bold tracking-[0.18em] text-ink/45 uppercase">Focus areas</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {exam.focus_areas.map((area) => (
                <li key={area} className="rounded-md bg-bg-light px-2.5 py-1 text-xs font-semibold text-olive-deep">
                  {area}
                </li>
              ))}
            </ul>
          </div>
        )}

        {exam.services.length > 0 && (
          <div className="mt-4">
            <p className="text-[0.65rem] font-bold tracking-[0.18em] text-ink/45 uppercase">{exam.services_label}</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-ink">
              {exam.services.map((service, i) => (
                <span key={service} className="flex items-center gap-2">
                  {i > 0 && (
                    <span aria-hidden className="text-crimson">
                      •
                    </span>
                  )}
                  {service}
                </span>
              ))}
            </p>
          </div>
        )}

        <div className="mt-auto pt-6">
          {active ? (
            <Link href={href} className={buttonClasses("primary", "md", "relative z-10 w-full gap-2")}>
              {cta}
              <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              disabled
              aria-describedby={`${exam.slug}-soon`}
              title={`${exam.abbreviation} preparation resources are coming soon.`}
              className={cn(
                buttonClasses("primary", "md", "w-full cursor-not-allowed gap-2 opacity-45 shadow-none hover:translate-y-0"),
              )}
            >
              <Lock className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
              {resourceCtaLabel(exam)}
              <span id={`${exam.slug}-soon`} className="sr-only">
                — resources are not available yet
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
