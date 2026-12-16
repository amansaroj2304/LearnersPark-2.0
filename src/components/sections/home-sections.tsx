import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Smartphone,
  Timer,
  TrendingUp,
  UserRoundCheck,
} from "lucide-react";
import { GetStartedDialog } from "@/components/auth/get-started-dialog";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

/* Shared type scale for the home page. Body copy is never smaller than 0.95rem
   so it stays readable on phones, and small labels stay at 0.8rem or above. */
const eyebrow =
  "text-[0.8rem] font-bold tracking-[0.2em] text-crimson uppercase";
const sectionTitle =
  "mt-3 text-[clamp(1.85rem,4vw,3rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-ink";
const sectionLead = "mt-4 max-w-2xl text-base leading-relaxed text-ink/75 sm:text-lg";

function SectionHeading({
  kicker,
  title,
  lead,
  center = false,
}: {
  kicker: string;
  title: string;
  lead?: string;
  center?: boolean;
}) {
  return (
    <div className={cn(center && "mx-auto text-center")}>
      <p className={eyebrow}>{kicker}</p>
      <h2 className={sectionTitle}>{title}</h2>
      {lead && <p className={cn(sectionLead, center && "mx-auto")}>{lead}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */

const journey = [
  {
    icon: BookOpenCheck,
    title: "Learn",
    body: "Understand the SSB sequence — screening, psychology, GTO, interview and conference — and what each assessor looks for.",
  },
  {
    icon: ClipboardCheck,
    title: "Practice",
    body: "Attempt CSSS mock tests, OPAM simulations, day-wise Daily Drills and SSB practice modules with real timers.",
  },
  {
    icon: TrendingUp,
    title: "Improve",
    body: "See a private report on your own answers and patterns after every attempt, then work on the weak areas.",
  },
  {
    icon: GraduationCap,
    title: "Succeed",
    body: "Build confidence and composure step by step, with mentor feedback on your written and spoken responses.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="journey-title" className="bg-white">
      <Container className="py-16 sm:py-20 lg:py-24">
        <SectionHeading
          kicker="How it works"
          title="Learn. Practice. Improve. Succeed."
          lead="One account covers every stage of SSB preparation. Start with a free test today and keep going as each module opens."
        />
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
          {journey.map(({ icon: Icon, title, body }, i) => (
            <li
              key={title}
              className="relative flex flex-col rounded-2xl border border-ink/10 bg-bg-light p-6 transition-shadow hover:shadow-[0_18px_40px_-28px_rgba(6,21,13,0.45)]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-crimson text-white">
                  <Icon className="h-6 w-6" strokeWidth={2} aria-hidden />
                </span>
                <span className="text-sm font-bold tracking-[0.16em] text-ink/50 uppercase">
                  Step {i + 1}
                </span>
              </div>
              <h3 className="mt-5 text-xl font-extrabold tracking-[-0.01em] text-ink">
                {title}
              </h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-ink/75">{body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Modules                                                             */
/* ------------------------------------------------------------------ */

const modules = [
  {
    icon: FileText,
    title: "CSSS mock tests",
    body: "Three 10-minute CSSS mock tests on memory, perception, reasoning and communication. +3 for a correct answer, −1 for a wrong one.",
    href: "/csss",
    cta: "Take a free test",
  },
  {
    icon: Compass,
    title: "OPAM practice tests",
    body: "Two free 120-question simulations — 60 personality statements, 35 forced-choice dilemmas and 25 situational scenarios — with a private report.",
    href: "/opam",
    cta: "Start OPAM Set 1",
  },
  {
    icon: Layers,
    title: "SSB sequence",
    body: "The full SSB sequence day by day, with practice modules and reference notes for each test as they open.",
    href: "/ssb",
    cta: "See the SSB plan",
  },
  {
    icon: CalendarDays,
    title: "Daily Drills",
    body: "Fifteen days of structured practice: one TAT picture, fifteen WAT words, ten SRT situations and a lecturette topic each day.",
    href: "/dossier",
    cta: "Open Daily Drills",
  },
  {
    icon: UserRoundCheck,
    title: "Mentorship",
    body: "A foundation mentorship programme that is free for every registered candidate, with a roadmap, assigned mentor and evaluated practice.",
    href: "/mentorship",
    cta: "Explore mentorship",
  },
];

export function Modules() {
  return (
    <section
      aria-labelledby="modules-title"
      className="bg-bg-light border-y border-ink/10"
    >
      <Container className="py-16 sm:py-20 lg:py-24">
        <SectionHeading
          kicker="Modules"
          title="Everything you need for the SSB"
          lead="Five practice modules that cover the whole journey, from the first screening test to the final conference."
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3">
          {modules.map(({ icon: Icon, title, body, href, cta }, i) => (
            <article
              key={title}
              className={cn(
                "group flex flex-col rounded-2xl border border-ink/10 bg-white p-6 transition-all hover:-translate-y-1 hover:shadow-[0_22px_50px_-30px_rgba(6,21,13,0.5)]",
                i === 0 && "sm:col-span-2 lg:col-span-1",
              )}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink text-white">
                <Icon className="h-6 w-6" strokeWidth={2} aria-hidden />
              </span>
              <h3 className="mt-5 text-xl font-extrabold tracking-[-0.01em] text-ink">
                {title}
              </h3>
              <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-ink/75">
                {body}
              </p>
              <Link
                href={href}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded text-[0.95rem] font-semibold text-crimson hover:underline"
              >
                {cta}
                <ArrowRight className="h-4 w-4" strokeWidth={2.4} aria-hidden />
              </Link>
            </article>
          ))}

          <div className="flex flex-col justify-center rounded-2xl bg-ink p-7 text-white sm:col-span-2 lg:col-span-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <div>
              <h3 className="text-2xl font-extrabold tracking-[-0.02em]">
                Start free — no card required
              </h3>
              <p className="mt-2 max-w-xl text-base leading-relaxed text-white/85">
                Create one account to attempt the free CSSS and OPAM tests, follow
                Daily Drills and track your progress over time.
              </p>
            </div>
            <GetStartedDialog
              className={buttonClasses(
                "primary",
                "lg",
                "mt-6 w-full shrink-0 gap-2.5 bg-white text-ink shadow-none hover:bg-sage/40 lg:mt-0 lg:w-auto",
              )}
            >
              Get Started for Free
              <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.6} aria-hidden />
            </GetStartedDialog>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Why Learners Park                                                   */
/* ------------------------------------------------------------------ */

const reasons = [
  {
    icon: ShieldCheck,
    title: "NDA · CDS · AFCAT",
    body: "Content is written for aspirants preparing for the entry-level SSB after NDA, CDS and AFCAT written exams.",
  },
  {
    icon: Timer,
    title: "Real timers",
    body: "Every test and drill runs on a timer, so you practise under conditions close to the real assessment.",
  },
  {
    icon: Lock,
    title: "Private reports",
    body: "Your answers and practice reports belong to you and your mentor. Nobody else sees your attempts.",
  },
  {
    icon: BarChart3,
    title: "Progress over time",
    body: "Track results across attempts and see where you are improving and where you need to work harder.",
  },
  {
    icon: GraduationCap,
    title: "Mentor feedback",
    body: "Every mentorship evaluation carries strengths, improvement areas and the next activities to focus on.",
  },
  {
    icon: Smartphone,
    title: "Works on any device",
    body: "Practise on your phone, tablet or laptop — your progress is saved to your account.",
  },
];

export function WhyLearnersPark() {
  return (
    <section aria-labelledby="why-title" className="bg-white">
      <Container className="py-16 sm:py-20 lg:py-24">
        <SectionHeading
          kicker="Why Learners Park"
          title="Built for serious SSB aspirants"
          lead="A disciplined, honest practice platform. No shortcuts and no promises of selection — just structured preparation that shows you exactly where you stand."
        />
        <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3">
          {reasons.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-crimson/10 text-crimson">
                <Icon className="h-6 w-6" strokeWidth={2} aria-hidden />
              </span>
              <div>
                <h3 className="text-lg font-bold text-ink">{title}</h3>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-ink/75">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                 */
/* ------------------------------------------------------------------ */

const faqs = [
  {
    q: "Is Learners Park free?",
    a: "You can start for free. Create an account to attempt the CSSS mock tests, the OPAM practice simulations, Daily Drills and the foundation mentorship programme. No credit card is required to get started.",
  },
  {
    q: "Is this an official SSB assessment?",
    a: "No. Learners Park is an independent practice platform and is not affiliated with the Services Selection Board. Our tests and drills follow the public format of each stage as a practice exercise. They are not official instruments and do not predict selection.",
  },
  {
    q: "Which exams does it cover?",
    a: "It is built for aspirants appearing for the SSB after NDA, CDS and AFCAT written exams.",
  },
  {
    q: "Do I need to create an account?",
    a: "Yes. One free account saves your results, keeps your progress in one place and gives you access to Daily Drills and mentorship. Signing up takes less than a minute.",
  },
  {
    q: "How does mentorship work?",
    a: "Register once and the foundation roadmap activates automatically with your student ID. The programme team assigns an approved mentor, who reviews your submitted assignments and gives written feedback on strengths and areas to improve.",
  },
  {
    q: "How much time does Daily Drills take?",
    a: "About 25 minutes a day. Each day has one TAT picture, fifteen WAT words, ten SRT situations and one lecturette topic, with section timers and autosave, so you can stop and resume without losing work.",
  },
];

export function Faq() {
  return (
    <section
      aria-labelledby="faq-title"
      className="bg-bg-light border-t border-ink/10"
    >
      <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 lg:py-24">
        <SectionHeading
          kicker="FAQ"
          title="Questions, answered"
          lead="Everything you need to know before your first test."
        />
        <div className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white">
          {faqs.map(({ q, a }) => (
            <details key={q} className="group px-5 sm:px-7">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-base font-bold text-ink sm:text-lg [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-crimson transition-transform group-open:rotate-180"
                  strokeWidth={2.4}
                  aria-hidden
                />
              </summary>
              <p className="pb-5 text-[0.95rem] leading-relaxed text-ink/75 sm:text-base">
                {a}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Closing call to action                                              */
/* ------------------------------------------------------------------ */

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="bg-white">
      <Container className="py-16 sm:py-20 lg:py-24">
        <div className="relative isolate overflow-hidden rounded-3xl bg-crimson px-6 py-12 text-center text-white sm:px-10 sm:py-16">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -right-24 -z-10 h-[320px] w-[320px] rounded-full bg-crimson-shape/70 blur-3xl"
          />
          <h2
            id="cta-title"
            className="mx-auto max-w-3xl text-[clamp(1.9rem,4vw,3rem)] font-extrabold leading-[1.08] tracking-[-0.03em]"
          >
            Your SSB preparation starts with one free test
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Learn, practise and improve — one step at a time. Free to start, no
            credit card required.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <GetStartedDialog
              className={buttonClasses(
                "primary",
                "lg",
                "w-full gap-2.5 bg-white text-ink shadow-none hover:bg-sage/40 sm:w-auto",
              )}
            >
              Get Started for Free
              <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.6} aria-hidden />
            </GetStartedDialog>
            <Link
              href="/csss"
              className="inline-flex h-16 w-full items-center justify-center gap-2 rounded-lg border-2 border-white px-8 text-base font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto"
            >
              <FileText className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              Try CSSS Test Free
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
