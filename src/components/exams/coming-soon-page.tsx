import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BellRing, ShieldCheck } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { HudRing, TopoLines } from "@/components/ui/decor";
import { bannerAlt, examBanner, launchLabel, type Examination } from "@/lib/exams/types";
import type { BatchWithSeats } from "@/lib/exams/batches";
import { BatchesSection } from "./batches-section";
import { ExamArt } from "./exam-art";
import { ExaminationStatusBadge } from "./status-badge";

/**
 * ComingSoonPage — the dedicated, designed page for an examination that is not
 * active yet. Used for every examination detail URL while its status is
 * Coming Soon (and as the admin preview of that page). Never promises a
 * launch date unless an administrator has configured one.
 */
export function ComingSoonPage({
  exam,
  others = [],
  preview = false,
  batches = [],
  enrolledBatchSlug = null,
}: {
  exam: Examination;
  others?: Examination[];
  preview?: boolean;
  batches?: BatchWithSeats[];
  enrolledBatchSlug?: string | null;
}) {
  const launch = launchLabel(exam.launch_date);
  const banner = examBanner(exam);

  return (
    <main id="main" className="flex-1 bg-bg-light">
      {preview && (
        <div className="bg-gold px-5 py-2 text-center text-xs font-bold tracking-[0.08em] text-ink uppercase">
          Administrator preview — exactly what students see for {exam.abbreviation}
        </div>
      )}

      <section
        aria-labelledby="soon-title"
        className="relative isolate overflow-hidden bg-[linear-gradient(135deg,#06150d_0%,#0d2116_55%,#1b3020_100%)] text-white"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <TopoLines className="absolute -top-6 right-0 h-[90%] w-[55%] text-white/[0.06]" />
          <HudRing className="absolute top-1/2 right-[-90px] h-[360px] w-[360px] -translate-y-1/2 text-gold/10 sm:right-[4%]" />
          <div className="absolute inset-0 bg-[radial-gradient(110%_80%_at_0%_0%,rgba(206,154,58,0.12),transparent_55%)]" />
        </div>

        <Container className="relative z-10 py-14 sm:py-20 lg:py-24">
          <Link
            href="/written-examination"
            className="inline-flex items-center gap-2 text-sm font-semibold text-white/65 transition-colors hover:text-gold"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Written Examination
          </Link>

          <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <ExaminationStatusBadge status={exam.status} launch={launch} />
              <h1
                id="soon-title"
                className="mt-6 text-[clamp(2.6rem,7vw,5rem)] leading-[0.95] font-extrabold tracking-[-0.04em]"
              >
                <span className="block text-gold">{exam.abbreviation}</span>
                <span className="mt-2 block text-[clamp(1.4rem,3vw,2.1rem)] font-semibold tracking-[-0.02em] text-white/85">
                  Preparation is underway.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
                We are building structured learning resources, practice questions and examination-oriented
                preparation material for the {exam.full_name}.
              </p>
              <p className="mt-3 max-w-xl text-base font-bold text-white">
                Stay tuned to LearnSSB<span className="text-gold">.</span>
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/written-examination" className={buttonClasses("primary", "md", "gap-2 bg-gold text-ink hover:bg-gold/90")}>
                  Explore other examinations
                </Link>
                <Link
                  href="/ssb"
                  className={buttonClasses("outline", "md", "border-white/40 text-white hover:bg-white/10")}
                >
                  Prepare for SSB meanwhile
                </Link>
              </div>
            </div>

            <div className="relative hidden aspect-[12/7] overflow-hidden rounded-3xl border border-gold/30 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9)] lg:block">
              {banner ? (
                <Image
                  src={banner}
                  alt={bannerAlt(exam)}
                  fill
                  priority
                  sizes="(min-width: 1024px) 40vw, 0vw"
                  className="object-cover"
                />
              ) : (
                <ExamArt slug={exam.slug} className="absolute inset-0 h-full w-full text-gold/85" />
              )}
              <div aria-hidden className="absolute inset-0 ring-1 ring-inset ring-white/10" />
            </div>
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-16">
        <Container className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
            <p className="text-[0.7rem] font-bold tracking-[0.2em] text-crimson uppercase">What this examination covers</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-ink">{exam.full_name}</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">{exam.intro}</p>
            {exam.focus_areas.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {exam.focus_areas.map((area) => (
                  <li key={area} className="rounded-md bg-bg-light px-3 py-1.5 text-xs font-semibold text-olive-deep">
                    {area}
                  </li>
                ))}
              </ul>
            )}
            {exam.services.length > 0 && (
              <p className="mt-5 text-sm text-ink/65">
                <span className="font-bold text-ink">{exam.services_label}: </span>
                {exam.services.join(" • ")}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex gap-4 rounded-2xl border border-ink/10 bg-white p-5">
              <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-crimson" aria-hidden="true" />
              <div>
                <p className="font-bold text-ink">No launch date announced yet</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/60">
                  {launch
                    ? `Planned launch: ${launch}.`
                    : "We do not promise dates we cannot keep. Resources open on this page as soon as they are ready and verified."}
                </p>
              </div>
            </div>
            <div className="flex gap-4 rounded-2xl border border-ink/10 bg-white p-5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-olive-deep" aria-hidden="true" />
              <div>
                <p className="font-bold text-ink">Verified information only</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/60">
                  Syllabus, eligibility and pattern details will be checked against official notifications before
                  they are published. This introduction is not a substitute for the latest official notification.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <BatchesSection exam={exam} batches={batches} enrolledBatchSlug={enrolledBatchSlug} />

      {others.length > 0 && (
        <section aria-labelledby="others-title" className="border-t border-ink/10 bg-white py-12">
          <Container>
            <h2 id="others-title" className="text-lg font-bold text-ink">
              Other written examinations
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {others.map((other) => (
                <li key={other.slug}>
                  <Link
                    href={`/written-examination/${other.slug}`}
                    className="group flex items-center justify-between rounded-2xl border border-ink/10 bg-bg-light px-5 py-4 transition-colors hover:border-ink/25 hover:bg-bg-light-2"
                  >
                    <span className="min-w-0 pr-3">
                      <span className="block text-lg font-extrabold text-ink">{other.abbreviation}</span>
                      <span className="block text-xs text-ink/55">{other.full_name}</span>
                    </span>
                    <span className="shrink-0">
                      <ExaminationStatusBadge status={other.status} size="sm" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
    </main>
  );
}
