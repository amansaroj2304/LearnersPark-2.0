import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, Lock, Users } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  batchDashboardPath,
  batchPath,
  canRegister,
  formatBatchDate,
  registrationLabel,
  seatsLeft,
  type BatchWithSeats,
} from "@/lib/exams/batches";
import type { Examination } from "@/lib/exams/types";

/**
 * Batches of an examination (e.g. NDA "Sierra 20"). Shown on the Coming Soon
 * page: students can register while the examination is still Coming Soon; the
 * batch dashboard then opens with their student account.
 */
export function BatchesSection({
  exam,
  batches,
  enrolledBatchSlug,
}: {
  exam: Examination;
  batches: BatchWithSeats[];
  enrolledBatchSlug?: string | null;
}) {
  if (!batches.length) return null;

  return (
    <section id="batches" aria-labelledby="batches-title" className="scroll-mt-24 border-t border-ink/10 bg-bg-light py-14 sm:py-16">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 text-[0.7rem] font-bold tracking-[0.22em] text-crimson uppercase">
              <span aria-hidden className="h-px w-10 bg-crimson" /> {exam.abbreviation} batches
            </p>
            <h2 id="batches-title" className="mt-3 text-[clamp(1.7rem,3.4vw,2.5rem)] font-extrabold tracking-[-0.03em] text-ink">
              Register for your batch
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/60 sm:text-base">
              Registration is open now. Batches get early access to the {exam.abbreviation} preparation resources as they
              are published, and a personal batch dashboard on your Learners Park account.
            </p>
          </div>
        </div>

        <ul className="mt-8 grid gap-5 lg:grid-cols-2">
          {batches.map((batch) => {
            const enrolled = enrolledBatchSlug === batch.slug;
            const left = seatsLeft(batch);
            const open = canRegister(batch);
            return (
              <li
                key={batch.id}
                className="relative flex flex-col overflow-hidden rounded-3xl border border-ink/10 bg-white p-6 shadow-[0_24px_60px_-46px_rgba(6,21,13,0.6)] sm:p-7"
              >
                <div aria-hidden className="absolute top-0 left-0 h-full w-1.5 bg-crimson" />
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[0.65rem] font-bold tracking-[0.2em] text-ink/45 uppercase">
                      {exam.abbreviation} · Written examination batch
                    </p>
                    <h3 className="mt-1 text-3xl font-extrabold tracking-[-0.03em] text-ink">{batch.name}</h3>
                  </div>
                  <span
                    className={
                      enrolled
                        ? "inline-flex items-center gap-1.5 rounded-full bg-[#2f9e5b]/12 px-3 py-1 text-xs font-bold text-[#256e42]"
                        : open
                          ? "inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-[#7a5c10]"
                          : "inline-flex items-center gap-1.5 rounded-full bg-ink/8 px-3 py-1 text-xs font-bold text-ink/55"
                    }
                  >
                    {enrolled ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                    {enrolled ? "You are registered" : registrationLabel(batch)}
                  </span>
                </div>

                {batch.description && <p className="mt-4 text-sm leading-relaxed text-ink/65">{batch.description}</p>}

                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-bg-light px-4 py-3">
                    <dt className="flex items-center gap-1.5 text-[0.65rem] font-bold tracking-[0.14em] text-ink/45 uppercase">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Starts
                    </dt>
                    <dd className="mt-1 font-bold text-ink">{formatBatchDate(batch.starts_on) ?? "To be announced"}</dd>
                  </div>
                  <div className="rounded-xl bg-bg-light px-4 py-3">
                    <dt className="flex items-center gap-1.5 text-[0.65rem] font-bold tracking-[0.14em] text-ink/45 uppercase">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" /> Seats
                    </dt>
                    <dd className="mt-1 font-bold text-ink">{left === null ? "Open" : `${left} left`}</dd>
                  </div>
                </dl>

                <div className="mt-6">
                  {enrolled ? (
                    <Link href={batchDashboardPath(exam.slug)} className={buttonClasses("primary", "md", "w-full gap-2")}>
                      Open my batch dashboard
                      <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                    </Link>
                  ) : open ? (
                    <Link href={batchPath(exam.slug, batch.slug)} className={buttonClasses("primary", "md", "w-full gap-2")}>
                      Register for {batch.name}
                      <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className={buttonClasses("primary", "md", "w-full cursor-not-allowed gap-2 opacity-45 shadow-none hover:translate-y-0")}
                    >
                      {registrationLabel(batch)}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
