import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getStudentContext } from "@/lib/mentorship/access";
import { CheckoutButton } from "@/components/mentorship/checkout-button";
import { formatInr } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = {
  title: "Mentorship plans | Learners Park",
  description:
    "Compare the free foundation programme and premium one-to-one SSB mentorship plans, including evaluations, sessions and mentor support.",
};

type Program = {
  id: string;
  slug: string;
  name: string;
  tier: string;
  tagline: string | null;
  description: string | null;
  price_paise: number;
  duration_days: number | null;
  features: string[] | null;
  evaluation_quota: number | null;
  session_quota: number | null;
  mentor_support: string | null;
  sort_order: number;
};

function durationLabel(program: Program) {
  if (program.tier === "free") return "Always available";
  if (!program.duration_days) return "Ongoing access";
  if (program.duration_days % 30 === 0) return `${program.duration_days / 30} month${program.duration_days > 30 ? "s" : ""}`;
  return `${program.duration_days} days`;
}

export default async function PlansPage() {
  const supabase = await createClient();
  const [{ data }, context] = await Promise.all([
    supabase
      .from("programs")
      .select("id,slug,name,tier,tagline,description,price_paise,duration_days,features,evaluation_quota,session_quota,mentor_support,sort_order")
      .eq("is_active", true)
      .order("sort_order"),
    getStudentContext(),
  ]);

  const programs = (data ?? []) as Program[];
  const activeProgramId = context?.plan.program?.id ?? null;

  return (
    <div className="bg-[#f3f4eb]">
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-10 text-center sm:pt-24">
        <p className="text-[11px] font-bold tracking-[0.2em] text-olive-deep uppercase">Plans</p>
        <h1 className="mx-auto mt-3 max-w-3xl font-serif text-4xl leading-tight font-semibold text-ink sm:text-5xl">
          Start free. Add a mentor when you need one.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink/65">
          Every candidate keeps the same permanent student identity. Premium plans add one-to-one
          mentorship, developmental evaluations and live practice sessions on top of the foundation
          programme — they never replace your history.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs font-semibold text-ink/60">
          <span className="rounded-full bg-white px-3 py-1.5">Verified payments only</span>
          <span className="rounded-full bg-white px-3 py-1.5">No duplicate accounts</span>
          <span className="rounded-full bg-white px-3 py-1.5">Cancel by simply not renewing</span>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="grid gap-5 lg:grid-cols-4">
          {programs.map((program) => {
            const premium = program.tier === "premium";
            const current = activeProgramId === program.id;
            return (
              <article
                key={program.id}
                className={`flex flex-col rounded-3xl border p-6 ${
                  premium
                    ? "border-ink bg-ink text-white shadow-xl shadow-ink/20"
                    : "border-ink/10 bg-white text-ink"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold">{program.name}</h2>
                  {current && (
                    <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                      Current
                    </span>
                  )}
                </div>
                <p className={`mt-1 text-xs font-semibold ${premium ? "text-white/60" : "text-olive-deep"}`}>
                  {program.tagline}
                </p>
                <p className="mt-5 text-3xl font-extrabold tabular-nums">
                  {program.price_paise === 0 ? "Free" : formatInr(program.price_paise)}
                  {program.price_paise > 0 && (
                    <span className={`ml-1 text-sm font-medium ${premium ? "text-white/50" : "text-ink/45"}`}>
                      / {durationLabel(program)}
                    </span>
                  )}
                </p>
                <p className={`mt-3 text-sm leading-relaxed ${premium ? "text-white/70" : "text-ink/65"}`}>
                  {program.description}
                </p>

                <dl className={`mt-5 grid grid-cols-2 gap-2 rounded-2xl p-3 text-center text-xs ${premium ? "bg-white/8" : "bg-[#f3f4eb]"}`}>
                  <div>
                    <dt className={premium ? "text-white/50" : "text-ink/45"}>Evaluations</dt>
                    <dd className="mt-0.5 font-bold">{program.evaluation_quota ?? 0}</dd>
                  </div>
                  <div>
                    <dt className={premium ? "text-white/50" : "text-ink/45"}>Live sessions</dt>
                    <dd className="mt-0.5 font-bold">{program.session_quota ?? 0}</dd>
                  </div>
                </dl>

                <ul className="mt-5 flex-1 space-y-2">
                  {(program.features ?? []).map((feature) => (
                    <li key={feature} className="flex gap-2 text-sm">
                      <span className={premium ? "text-gold" : "text-olive-deep"}>✓</span>
                      <span className={premium ? "text-white/80" : "text-ink/70"}>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  {current ? (
                    <Link
                      href="/mentorship/dashboard"
                      className={`flex w-full items-center justify-center rounded-full border px-6 py-3 text-sm font-bold ${
                        premium ? "border-white/30 text-white" : "border-ink/20 text-ink"
                      }`}
                    >
                      Go to dashboard
                    </Link>
                  ) : program.tier === "free" ? (
                    <Link
                      href={context ? "/mentorship/dashboard" : "/login?next=/mentorship/onboarding"}
                      className="flex w-full items-center justify-center rounded-full border border-ink/20 px-6 py-3 text-sm font-bold text-ink transition hover:border-ink/40"
                    >
                      {context ? "Included on your account" : "Join free"}
                    </Link>
                  ) : (
                    <CheckoutButton
                      programId={program.id}
                      signedIn={Boolean(context)}
                      label={context ? `Upgrade to ${program.name}` : "Sign in to choose"}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 grid gap-4 rounded-3xl border border-ink/10 bg-white p-6 sm:grid-cols-3">
          <div>
            <h3 className="text-sm font-bold text-ink">How activation works</h3>
            <p className="mt-1 text-sm text-ink/60">
              Payment is confirmed by the Razorpay webhook — never by the browser. Your subscription
              starts the moment the signature is verified.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">Offline payment</h3>
            <p className="mt-1 text-sm text-ink/60">
              Prefer UPI or bank transfer? The programme team can record a manual payment; an
              administrator verifies it before premium is enabled.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">What mentors can see</h3>
            <p className="mt-1 text-sm text-ink/60">
              Only your assigned mentor and authorised administrators see submissions and
              evaluations. Evaluations are developmental feedback, not official SSB scores.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
