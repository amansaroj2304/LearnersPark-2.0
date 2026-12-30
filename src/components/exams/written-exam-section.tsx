import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TopoLines } from "@/components/ui/decor";
import { isComingSoon, launchLabel, type Examination } from "@/lib/exams/types";
import { ExamArt } from "./exam-art";
import { ExaminationStatusBadge } from "./status-badge";

/**
 * Homepage promotional section for the Written Examination ecosystem.
 * Introduces the upcoming section without implying it is operational:
 * every examination is listed with its real status badge.
 */
export function WrittenExamSection({
  exams,
  entries = {},
}: {
  exams: Examination[];
  entries?: Record<string, { href: string; label: string }>;
}) {
  if (exams.length === 0) return null;

  return (
    <section
      id="written-examination"
      aria-labelledby="written-exam-title"
      className="relative isolate overflow-hidden border-y border-ink/10 bg-white scroll-mt-24"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <TopoLines className="absolute -top-8 left-0 h-[110%] w-[45%] text-ink/[0.05]" />
        <div className="absolute inset-0 bg-[radial-gradient(90%_90%_at_100%_0%,rgba(206,154,58,0.10),transparent_60%)]" />
      </div>

      <Container className="relative z-10 py-16 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="reveal-up">
            <div className="flex items-center gap-4">
              <span aria-hidden className="h-[2px] w-10 shrink-0 bg-crimson sm:w-14" />
              <p className="text-[0.7rem] font-semibold tracking-[0.25em] text-crimson uppercase sm:text-xs">
                New · Written Examination
              </p>
            </div>
            <h2
              id="written-exam-title"
              className="mt-4 text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink"
            >
              Written Examination Preparation
              <span className="mt-1 block text-[0.55em] font-semibold tracking-[-0.01em] text-crimson">
                Your First Step Towards the Uniform.
              </span>
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/65 sm:text-lg">
              Prepare for NDA, CDSE, AFCAT and CGCAT with a dedicated examination preparation ecosystem.
            </p>
            <p className="mt-6 text-base font-bold tracking-[0.18em] text-ink uppercase sm:text-lg">
              NDA <span aria-hidden className="mx-2 text-crimson">•</span> CDSE{" "}
              <span aria-hidden className="mx-2 text-crimson">•</span> AFCAT{" "}
              <span aria-hidden className="mx-2 text-crimson">•</span> CGCAT
            </p>
            <div className="mt-8">
              <Link href="/written-examination" className={buttonClasses("primary", "lg", "w-full gap-2.5 px-5 whitespace-normal text-center sm:w-auto sm:min-w-[17rem] sm:whitespace-nowrap sm:px-8")}>
                Explore Written Examination
                <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.6} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {exams.map((exam) => (
              <li key={exam.slug}>
                <Link
                  href={entries[exam.slug]?.href ?? `/written-examination/${exam.slug}`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-bg-light p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[0_20px_40px_-30px_rgba(6,21,13,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/45 motion-reduce:hover:translate-y-0"
                >
                  <ExamArt
                    slug={exam.slug}
                    className="pointer-events-none absolute -right-6 -bottom-4 h-24 w-auto text-ink/[0.08] transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xl font-extrabold tracking-[-0.02em] text-ink">{exam.abbreviation}</span>
                    <ExaminationStatusBadge status={exam.status} launch={launchLabel(exam.launch_date)} size="sm" />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-ink/55">{exam.full_name}</p>
                  {isComingSoon(exam) && (
                    <p className="relative mt-3 text-[0.7rem] font-bold tracking-[0.14em] text-olive-deep uppercase">
                      In preparation
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
