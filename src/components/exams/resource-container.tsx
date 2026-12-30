import Link from "next/link";
import { ArrowLeft, Construction, Lock } from "lucide-react";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";
import { moduleLabel, type Examination } from "@/lib/exams/types";
import { ExaminationStatusBadge } from "./status-badge";
import { BatchesSection } from "./batches-section";
import type { BatchWithSeats } from "@/lib/exams/batches";

/**
 * ExaminationResourceContainer — the shell every future resource module
 * (overview, notes, practice, mock tests, analytics…) will render inside.
 *
 * It only renders when ExaminationAccessGuard reports `public` access, and it
 * lists modules from `enabled_modules`. A module that is enabled but has no
 * published content yet is shown as "Opening soon" — never as a link to an
 * empty or broken page. Future modules drop in as `children`.
 */
export function ExaminationResourceContainer({
  exam,
  batches = [],
  enrolledBatchSlug = null,
  children,
}: {
  exam: Examination;
  batches?: BatchWithSeats[];
  enrolledBatchSlug?: string | null;
  children?: React.ReactNode;
}) {
  const modules = exam.enabled_modules;

  return (
    <main id="main" className="flex-1 bg-bg-light">
      <section className="border-b border-ink/10 bg-[linear-gradient(120deg,#f7f6ee_0%,#eef0e1_100%)]">
        <Container className="py-10 sm:py-14">
          <Link
            href="/written-examination"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink/60 transition-colors hover:text-crimson"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Written Examination
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <h1 className="text-[clamp(2rem,4.5vw,3.2rem)] leading-none font-extrabold tracking-[-0.03em] text-ink">
              {exam.abbreviation}
            </h1>
            <ExaminationStatusBadge status={exam.status} />
          </div>
          <p className="mt-2 text-lg font-semibold text-crimson">{exam.full_name}</p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/65">{exam.intro}</p>
        </Container>
      </section>

      <Container className="py-10 sm:py-14">
        {children ?? (
          <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
            <p className="flex items-center gap-2 text-[0.7rem] font-bold tracking-[0.2em] text-crimson uppercase">
              <Construction className="h-4 w-4" aria-hidden="true" /> Preparation modules
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-ink">
              {modules.length ? "Modules are opening one by one" : "Preparation is underway."}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/60">
              Resources appear here as soon as they are published. Until then, nothing below is available to
              open.
            </p>
            {modules.length > 0 && (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {modules.map((id) => (
                  <li
                    key={id}
                    className={cn(
                      "flex items-center justify-between rounded-xl border border-ink/10 bg-bg-light px-4 py-3",
                    )}
                  >
                    <span className="text-sm font-semibold text-ink">{moduleLabel(id)}</span>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-ink/8 px-2 py-0.5 text-[11px] font-bold text-ink/55">
                      <Lock className="h-3 w-3" aria-hidden="true" /> Opening soon
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Container>

      {batches.length > 0 && <BatchesSection exam={exam} batches={batches} enrolledBatchSlug={enrolledBatchSlug} />}
    </main>
  );
}
