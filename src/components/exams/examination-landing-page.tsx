import Link from "next/link";
import { ArrowRight, BarChart3, BookOpen, FileCheck2, Info, Layers } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { HudRing, TopoLines, TripleChevron } from "@/components/ui/decor";
import type { Examination } from "@/lib/exams/types";
import { ExaminationCard } from "./exam-card";

/**
 * ExaminationLandingPage — /written-examination
 * Premium, defence-inspired hero + the four examination cards. All content is
 * driven by the examination configuration, so activating an exam (status ->
 * Active from /admin/exams) changes these cards automatically.
 */
export function ExaminationLandingPage({
  exams,
  entries = {},
}: {
  exams: Examination[];
  entries?: Record<string, { href: string; label: string }>;
}) {
  const comingSoon = exams.filter((e) => e.status === "coming_soon").length;

  return (
    <main id="main" className="flex-1">
      <section
        aria-labelledby="written-title"
        className="relative isolate overflow-hidden bg-[linear-gradient(135deg,#f3f4eb_0%,#ecefdf_50%,#e4e7d8_100%)]"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <TopoLines className="absolute -top-10 right-0 h-[95%] w-[55%] text-ink/[0.05]" />
          <TripleChevron className="absolute bottom-[12%] left-[2%] hidden h-[18%] w-auto text-crimson/15 lg:block" />
          <HudRing className="absolute top-1/2 right-[4%] hidden h-[300px] w-[300px] -translate-y-1/2 text-ink/[0.07] lg:block" />
          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg,#06150d 0 1px,transparent 1px 16px), repeating-linear-gradient(45deg,#06150d 0 1px,transparent 1px 16px)",
            }}
          />
        </div>

        <Container className="relative z-10 py-14 sm:py-20 lg:py-24">
          <div className="max-w-[48rem]">
            <div className="reveal-up flex items-center gap-4">
              <span aria-hidden className="h-[2px] w-10 shrink-0 bg-crimson sm:w-16" />
              <p className="text-[0.7rem] font-semibold tracking-[0.25em] text-ink/80 uppercase sm:text-sm">
                Written Examination
              </p>
            </div>

            <h1
              id="written-title"
              className="reveal-up mt-6 text-[clamp(2.3rem,5.6vw,4.6rem)] leading-[1.06] font-medium tracking-[-0.03em] text-ink [animation-delay:60ms]"
            >
              Written Examination
              <span className="mt-1 block font-extrabold tracking-[-0.04em] text-crimson">Preparation</span>
            </h1>

            <p className="reveal-up mt-5 text-[clamp(1.2rem,2.4vw,1.75rem)] font-bold tracking-[-0.01em] text-ink [animation-delay:120ms]">
              Your First Step Towards the Uniform
            </p>

            <p className="reveal-up mt-4 max-w-2xl text-base leading-relaxed text-ink/70 sm:text-lg [animation-delay:180ms]">
              Prepare for India&apos;s leading defence entrance examinations with structured learning resources,
              examination-oriented practice, mock tests and performance analysis — all in one place.
            </p>

            <div className="reveal-up mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6 [animation-delay:240ms]">
              <p className="text-lg font-bold tracking-[0.16em] text-ink uppercase sm:text-xl">
                NDA <span aria-hidden className="mx-2 text-crimson">•</span> CDSE{" "}
                <span aria-hidden className="mx-2 text-crimson">•</span> AFCAT{" "}
                <span aria-hidden className="mx-2 text-crimson">•</span> CGCAT
              </p>
            </div>

            <div className="reveal-up mt-6 inline-flex items-center gap-2.5 rounded-full border border-gold/60 bg-white/70 px-4 py-2 text-sm font-semibold text-ink backdrop-blur [animation-delay:300ms]">
              <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-gold motion-reduce:animate-none" />
              The foundation of your defence journey is coming soon.
            </div>

            <div className="reveal-up mt-9 flex flex-wrap gap-3 [animation-delay:360ms]">
              <Link href="#examinations" className={buttonClasses("primary", "md", "gap-2")}>
                View examinations
                <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
              </Link>
              <Link href="/ssb" className={buttonClasses("outline", "md")}>
                SSB preparation
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* What is being built — honest, unnumbered promise of structure */}
      <section aria-labelledby="ecosystem-title" className="relative -mt-px bg-ink text-white">
        <Container className="py-12 sm:py-14">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-[0.7rem] font-bold tracking-[0.22em] text-gold uppercase">One preparation ecosystem</p>
              <h2 id="ecosystem-title" className="mt-2 text-[clamp(1.6rem,3vw,2.2rem)] leading-tight font-extrabold tracking-[-0.03em]">
                Written examination and SSB preparation, under one account.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65">
                Your existing Learners Park account will carry both: written examination practice alongside the
                CSSS, OPAM and SSB modules you already use. Nothing is available to open until it is published.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: BookOpen, title: "Structured learning resources", body: "Subject-wise material, notes and revision sheets." },
                { icon: FileCheck2, title: "Examination-oriented practice", body: "Topic-wise practice questions and previous year questions." },
                { icon: Layers, title: "Mock tests", body: "Chapter, sectional and full-length mock tests." },
                { icon: BarChart3, title: "Performance analysis", body: "Your own progress, never a predicted selection chance." },
              ].map((item) => (
                <li key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <item.icon className="h-5 w-5 text-gold" strokeWidth={2} aria-hidden="true" />
                  <p className="mt-3 font-bold">{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">{item.body}</p>
                  <p className="mt-3 text-[0.65rem] font-bold tracking-[0.16em] text-gold/80 uppercase">In preparation</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* Examination cards */}
      <section id="examinations" aria-labelledby="exams-title" className="scroll-mt-24 bg-bg-light py-16 sm:py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-[0.7rem] font-bold tracking-[0.22em] text-crimson uppercase">Examinations</p>
              <h2 id="exams-title" className="mt-2 text-[clamp(1.8rem,3.6vw,2.7rem)] font-extrabold tracking-[-0.03em] text-ink">
                Four examinations. Four dedicated preparation pathways.
              </h2>
            </div>
            <p className="rounded-full border border-gold/60 bg-white px-4 py-1.5 text-xs font-bold tracking-[0.12em] text-ink/75 uppercase">
              {comingSoon} of {exams.length} coming soon
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 md:gap-7">
            {exams.map((exam, i) => (
              <ExaminationCard key={exam.slug} exam={exam} entry={entries[exam.slug]} style={{ animationDelay: `${120 + i * 90}ms` }} />
            ))}
          </div>

          <div className="mt-10 flex gap-3 rounded-2xl border border-ink/10 bg-white px-5 py-4">
            <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-olive-deep" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-ink/55">
              Note: examination descriptions and focus areas are introductory, not a substitute for the latest
              official recruitment notification.
            </p>
          </div>
        </Container>
      </section>
    </main>
  );
}
