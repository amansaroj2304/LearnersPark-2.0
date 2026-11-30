import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ClipboardCheck,
  Compass,
  GraduationCap,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Container } from "@/components/ui/container";
import { buttonClasses } from "@/components/ui/button";
import { getStudentContext } from "@/lib/mentorship/access";
import { createClient } from "@/lib/supabase/server";
import { formatInr } from "@/lib/mentorship/constants";
import type { ProgramRow } from "@/lib/mentorship/access";

export const instant = false;

export const metadata: Metadata = {
  title: "SSB Mentorship Programme | Learners Park",
  description:
    "A structured SSB mentorship programme: free foundation access for every candidate and premium personal mentoring with evaluations, sessions and mock assessments.",
};

const modules = [
  {
    title: "Foundation",
    body: "SSB procedure, PIQ building and a clear picture of what each assessor looks for.",
  },
  {
    title: "Psychology",
    body: "TAT, WAT, SRT and SDT practice, submitted and reviewed by a mentor.",
  },
  {
    title: "GTO",
    body: "GD, GPE, PGT, HGT, command task and lecturette preparation with feedback.",
  },
  {
    title: "Personal interview",
    body: "PIQ analysis, personal questions and a full mock interview.",
  },
  {
    title: "Personality",
    body: "Communication, initiative and teamwork, built through weekly practice.",
  },
  {
    title: "Final preparation",
    body: "A full mock SSB with a consolidated report and a written improvement plan.",
  },
];

const steps = [
  { title: "Register once", body: "Your Learners Park account becomes your permanent mentorship profile." },
  { title: "Get the free roadmap", body: "The foundation programme activates automatically with your student ID." },
  { title: "Choose a mentor", body: "Premium candidates are matched with an approved mentor by the programme team." },
  { title: "Practise and submit", body: "Work through assignments and submit written, audio, video or document responses." },
  { title: "Review feedback", body: "Every evaluation carries strengths, improvement areas and next activities." },
];

export default async function MentorshipPage() {
  const context = await getStudentContext();
  const supabase = await createClient();
  const { data: programs } = await supabase
    .from("programs")
    .select("id,slug,name,tier,tagline,description,price_paise,duration_days,features,mentor_support,sort_order,is_active,evaluation_quota,session_quota")
    .eq("is_active", true)
    .order("sort_order");

  const plans = (programs ?? []) as ProgramRow[];
  const free = plans.find((plan) => plan.tier === "free");
  const premium = plans.filter((plan) => plan.tier === "premium");
  const featured = premium.find((plan) => plan.slug === "premium-complete") ?? premium[0];

  return (
    <div className="min-h-screen bg-bg-light">
      <SiteHeader />

      <section className="relative overflow-hidden border-b border-ink/10 bg-[linear-gradient(120deg,#f7f6ee_0%,#f1f0e3_55%,#e9ead9_100%)]">
        <div className="pointer-events-none absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full bg-crimson/8 blur-3xl" />
        <Container className="relative grid gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-bold tracking-[0.2em] text-crimson uppercase">
              <span className="h-px w-10 bg-crimson" /> SSB Mentorship Programme
            </p>
            <h1 className="mt-6 text-[clamp(2.4rem,5vw,3.9rem)] leading-[1.02] font-extrabold tracking-[-0.035em] text-ink">
              Preparation with a mentor who{" "}
              <span className="text-crimson">reads your work</span>.
            </h1>
            <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-ink/70">
              A complete mentoring ecosystem inside Learners Park: a structured roadmap, evaluated
              psychology and GTO practice, live sessions and a permanent record of every attempt.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {context ? (
                <Link href="/mentorship/dashboard" className={buttonClasses("primary", "md", "gap-2")}>
                  Open my mentorship dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link href="/login?next=/mentorship/dashboard" className={buttonClasses("primary", "md", "gap-2")}>
                  Start with the free programme <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link href="#plans" className={buttonClasses("outline", "md")}>
                Compare programmes
              </Link>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-ink/10 pt-6">
              <div>
                <dt className="text-[11px] font-bold tracking-[0.14em] text-ink/45 uppercase">Modules</dt>
                <dd className="mt-1 text-2xl font-extrabold text-ink">6</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold tracking-[0.14em] text-ink/45 uppercase">Assessments</dt>
                <dd className="mt-1 text-2xl font-extrabold text-ink">9</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold tracking-[0.14em] text-ink/45 uppercase">Free access</dt>
                <dd className="mt-1 text-2xl font-extrabold text-ink">Always</dd>
              </div>
            </dl>
          </div>

          <div className="relative">
            <div className="rounded-3xl border border-ink/10 bg-white p-6 shadow-[0_30px_80px_-50px_rgba(6,21,13,0.6)]">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold tracking-[0.16em] text-ink/45 uppercase">This week</p>
                <span className="rounded-md bg-gold/15 px-2 py-0.5 text-[11px] font-bold text-[#7d5f10] uppercase">
                  Mentor-reviewed
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {[
                  { label: "TAT story review", state: "Feedback ready", tone: "text-[#256e42]" },
                  { label: "Lecturette recording", state: "Submitted", tone: "text-ink/50" },
                  { label: "Mock interview", state: "Thu · 6:00 pm", tone: "text-crimson" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between rounded-xl border border-ink/8 bg-[#fafaf4] px-4 py-3">
                    <span className="text-sm font-semibold text-ink">{row.label}</span>
                    <span className={`text-xs font-bold ${row.tone}`}>{row.state}</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl bg-ink p-4 text-white">
                <p className="text-[11px] font-bold tracking-[0.16em] text-gold uppercase">Internal learning metric</p>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  Progress is measured on practice completion and mentor observation — never on a
                  predicted chance of recommendation.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-16">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] text-crimson uppercase">The programme</p>
              <h2 className="mt-2 text-[clamp(1.7rem,3vw,2.3rem)] font-extrabold tracking-[-0.03em] text-ink">
                Six modules, one preparation history
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink/60">
              Every activity keeps its instructions, resources, due date, submission and evaluation
              in the same profile — from your first TAT story to your final mock SSB.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map((module, index) => (
              <article key={module.title} className="rounded-2xl border border-ink/10 bg-white p-6">
                <span className="text-sm font-extrabold text-gold">0{index + 1}</span>
                <h3 className="mt-3 text-lg font-bold text-ink">{module.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/60">{module.body}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section id="plans" className="border-y border-ink/10 bg-white py-16">
        <Container>
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold tracking-[0.2em] text-crimson uppercase">Free and premium</p>
            <h2 className="mt-2 text-[clamp(1.7rem,3vw,2.3rem)] font-extrabold tracking-[-0.03em] text-ink">
              Start free. Add a mentor when you are ready.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/60">
              Free candidates get the foundation roadmap and practice material. Premium candidates get
              a dedicated mentor, individual evaluation and scheduled sessions. Upgrading keeps the
              same account and every past record.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {free && (
              <article className="rounded-3xl border border-ink/12 bg-[#fafaf4] p-7">
                <p className="text-[11px] font-bold tracking-[0.16em] text-ink/45 uppercase">Free access</p>
                <h3 className="mt-2 text-2xl font-extrabold text-ink">{free.name}</h3>
                <p className="mt-1 text-sm text-ink/55">{free.tagline}</p>
                <p className="mt-6 text-4xl font-extrabold tracking-[-0.03em] text-ink">₹0</p>
                <p className="text-xs text-ink/50">For every registered candidate</p>
                <ul className="mt-6 space-y-2.5">
                  {(free.features ?? []).map((feature) => (
                    <li key={feature} className="flex gap-2.5 text-sm text-ink/75">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-olive-deep" strokeWidth={2.6} />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  href={context ? "/mentorship/dashboard" : "/login?next=/mentorship/dashboard"}
                  className={buttonClasses("outline", "md", "mt-8 w-full")}
                >
                  {context ? "Open my dashboard" : "Create a free account"}
                </Link>
              </article>
            )}

            {featured && (
              <article className="relative rounded-3xl border-2 border-crimson bg-ink p-7 text-white">
                <span className="absolute -top-3 left-7 rounded-md bg-gold px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-ink uppercase">
                  Most complete
                </span>
                <p className="text-[11px] font-bold tracking-[0.16em] text-gold uppercase">Premium</p>
                <h3 className="mt-2 text-2xl font-extrabold">{featured.name}</h3>
                <p className="mt-1 text-sm text-white/60">{featured.tagline}</p>
                <p className="mt-6 text-4xl font-extrabold tracking-[-0.03em]">
                  {formatInr(featured.price_paise)}
                </p>
                <p className="text-xs text-white/50">
                  {featured.duration_days ? `${featured.duration_days} days of mentoring` : "Open-ended"}
                </p>
                <ul className="mt-6 space-y-2.5">
                  {(featured.features ?? []).map((feature) => (
                    <li key={feature} className="flex gap-2.5 text-sm text-white/85">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" strokeWidth={2.6} />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  href={context ? "/mentorship/plans" : "/login?next=/mentorship/plans"}
                  className={buttonClasses("primary", "md", "mt-8 w-full bg-gold text-ink hover:bg-gold/90")}
                >
                  View premium plans
                </Link>
                <p className="mt-4 text-[11px] leading-relaxed text-white/45">
                  Payment activates access only after the payment gateway or the programme team
                  verifies it.
                </p>
              </article>
            )}
          </div>

          {premium.length > 1 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {premium
                .filter((plan) => plan.id !== featured?.id)
                .map((plan) => (
                  <div key={plan.id} className="rounded-2xl border border-ink/10 bg-[#fafaf4] p-5">
                    <p className="text-sm font-bold text-ink">{plan.name}</p>
                    <p className="mt-1 text-xs text-ink/55">
                      {formatInr(plan.price_paise)} · {plan.duration_days} days
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-ink/55">{plan.tagline}</p>
                  </div>
                ))}
            </div>
          )}
        </Container>
      </section>

      <section className="py-16">
        <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-crimson uppercase">How it works</p>
            <h2 className="mt-2 text-[clamp(1.7rem,3vw,2.3rem)] font-extrabold tracking-[-0.03em] text-ink">
              From registration to your SSB date
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/60">
              The programme is built around one permanent student profile. Nothing is overwritten:
              resubmissions create a new version and every evaluation keeps its mentor and date.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/mentor/apply" className={buttonClasses("outline", "sm", "gap-2")}>
                <UserRoundCheck className="h-4 w-4" /> Apply as a mentor
              </Link>
            </div>
          </div>
          <ol className="space-y-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4 rounded-2xl border border-ink/10 bg-white p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink text-sm font-extrabold text-gold">
                  {index + 1}
                </span>
                <div>
                  <p className="font-bold text-ink">{step.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink/60">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="border-t border-ink/10 bg-white py-14">
        <Container className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Compass, title: "Structured roadmap", body: "A defined sequence instead of random practice." },
            { icon: ClipboardCheck, title: "Real evaluation", body: "Criteria-based feedback written by a mentor." },
            { icon: CalendarCheck, title: "Live sessions", body: "One-to-one, group and mock SSB sessions." },
            { icon: ShieldCheck, title: "Private records", body: "Submissions and observations stay confidential." },
          ].map((item) => (
            <div key={item.title}>
              <item.icon className="h-5 w-5 text-crimson" strokeWidth={2.1} />
              <p className="mt-3 font-bold text-ink">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink/60">{item.body}</p>
            </div>
          ))}
        </Container>
        <Container className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#fafaf4] px-6 py-5">
            <div className="flex items-start gap-3">
              <GraduationCap className="mt-0.5 h-5 w-5 text-olive-deep" />
              <p className="max-w-2xl text-xs leading-relaxed text-ink/55">
                Mentor evaluations on this platform are developmental learning records. They are not
                official SSB, psychologist or selection board assessments, and no rating predicts
                recommendation.
              </p>
            </div>
            <Link href="/mentorship/plans" className="text-sm font-bold text-crimson hover:underline">
              See every plan →
            </Link>
          </div>
        </Container>
      </section>

      <SiteFooter />
    </div>
  );
}
