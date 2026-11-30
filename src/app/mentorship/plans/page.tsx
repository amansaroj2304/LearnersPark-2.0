import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

import { buttonClasses } from "@/components/ui/button";
import { getStudentContext } from "@/lib/mentorship/access";

export const instant = false;
export const metadata: Metadata = {
  title: "Free mentorship programme | Learners Park",
  description:
    "The Learners Park SSB Mentorship Programme is free for every registered candidate: roadmap, assignments, mentor evaluations and live sessions at no cost.",
};

const included = [
  "Full six-module roadmap: foundation, psychology, GTO, interview, personality and final preparation",
  "Every practice assignment, including TAT, WAT, SRT, SDT, GD, GPE, lecturette, PI and mock SSB",
  "Mentor evaluations with criterion-level feedback, strengths and next activities",
  "One-to-one and group practice sessions with attendance records",
  "Permanent student ID and complete submission history",
  "In-app notifications for new assignments, feedback and sessions",
];

export default async function PlansPage() {
  const context = await getStudentContext();

  return (
    <div className="min-h-screen bg-[#f3f4eb]">
      <SiteHeader />
      <section className="mx-auto max-w-4xl px-5 pt-16 pb-20 text-center sm:pt-24">
        <p className="text-[11px] font-bold tracking-[0.2em] text-olive-deep uppercase">Plans</p>
        <h1 className="mx-auto mt-3 max-w-3xl font-serif text-4xl leading-tight font-semibold text-ink sm:text-5xl">
          Free for every candidate. No payment required.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink/65">
          The entire mentorship programme — roadmap, assignments, mentor feedback and live sessions —
          is open to every registered Learners Park candidate at no cost. There is nothing to buy and
          no premium tier to unlock.
        </p>

        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-ink/10 bg-white p-8 text-left shadow-[0_30px_80px_-60px_rgba(6,21,13,0.5)]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-olive-deep uppercase">Full access</p>
              <p className="mt-1 text-5xl font-extrabold tracking-[-0.03em] text-ink">₹0</p>
            </div>
            <span className="rounded-full bg-[#2f9e5b]/12 px-3 py-1 text-xs font-bold text-[#256e42]">
              Free for everyone
            </span>
          </div>
          <ul className="mt-6 space-y-2.5">
            {included.map((item) => (
              <li key={item} className="flex gap-2.5 text-sm text-ink/75">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-olive-deep" strokeWidth={2.6} />
                {item}
              </li>
            ))}
          </ul>
          <Link
            href={context ? "/mentorship/dashboard" : "/login?next=/mentorship/dashboard"}
            className={buttonClasses("primary", "md", "mt-8 w-full")}
          >
            {context ? "Open my mentorship dashboard" : "Start free with Google"}
          </Link>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-ink/45">
            One permanent student profile. No card details, no subscriptions, no expiry.
          </p>
        </div>

        <div className="mx-auto mt-8 grid max-w-2xl gap-3 text-left sm:grid-cols-3">
          <div className="rounded-2xl border border-ink/10 bg-white p-4">
            <p className="text-sm font-bold text-ink">No hidden charges</p>
            <p className="mt-1 text-xs leading-relaxed text-ink/55">
              The programme team will announce separately if paid plans are introduced later.
            </p>
          </div>
          <div className="rounded-2xl border border-ink/10 bg-white p-4">
            <p className="text-sm font-bold text-ink">Mentor allocation</p>
            <p className="mt-1 text-xs leading-relaxed text-ink/55">
              The team assigns an approved mentor based on your profile and mentor capacity.
            </p>
          </div>
          <div className="rounded-2xl border border-ink/10 bg-white p-4">
            <p className="text-sm font-bold text-ink">Development only</p>
            <p className="mt-1 text-xs leading-relaxed text-ink/55">
              Evaluations are internal learning feedback, not official SSB or psychologist scores.
            </p>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
