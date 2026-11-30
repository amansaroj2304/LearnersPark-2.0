import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { Container } from "@/components/ui/container";
import { Field, inputClass, submitClass } from "@/components/mentorship/ui";
import { getStudentContext } from "@/lib/mentorship/access";
import { ENTRY_TYPES, EXAMS, MENTORSHIP_PREFS } from "@/lib/mentorship/constants";
import { completeOnboarding } from "@/lib/mentorship/actions/student";

export const instant = false;

export const metadata: Metadata = {
  title: "Set up your mentorship profile | Learners Park",
  robots: { index: false, follow: false },
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const context = await getStudentContext();
  if (!context) redirect("/login?next=/mentorship/onboarding");
  if (context.onboarded) redirect("/mentorship/dashboard");
  const { error } = await searchParams;

  return (
    <div className="min-h-screen bg-bg-light">
      <SiteHeader />
      <Container className="max-w-[860px] py-12">
        <p className="text-[11px] font-bold tracking-[0.2em] text-crimson uppercase">
          Mentorship · Step 1 of 2
        </p>
        <h1 className="mt-2 text-[clamp(1.8rem,3.4vw,2.5rem)] font-extrabold tracking-[-0.03em] text-ink">
          Build your SSB profile
        </h1>
        <span className="mt-3 block h-[3px] w-14 bg-gold" />
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink/60">
          Your mentor uses this to plan your roadmap. It stays on your permanent student record
          ({context.student.student_id}) and is only visible to you, your assigned mentor and the
          programme administrators.
        </p>

        {error && (
          <p className="mt-6 rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">
            {error}
          </p>
        )}

        <form action={completeOnboarding} className="mt-8 rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name">
              <input
                name="fullName"
                required
                defaultValue={context.student.full_name}
                className={inputClass}
                placeholder="As on your matriculation certificate"
              />
            </Field>
            <Field label="Mobile number" hint="Used by the programme team only.">
              <input
                name="mobile"
                required
                inputMode="numeric"
                maxLength={10}
                defaultValue={context.student.mobile ?? ""}
                className={inputClass}
                placeholder="10-digit number"
              />
            </Field>
            <Field label="SSB entry type">
              <select name="entryType" required defaultValue={context.student.entry_type ?? ""} className={inputClass}>
                <option value="" disabled>
                  Select entry type
                </option>
                {ENTRY_TYPES.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Examination">
              <select name="exam" required defaultValue={context.student.exam ?? ""} className={inputClass}>
                <option value="" disabled>
                  Select examination
                </option>
                {EXAMS.map((exam) => (
                  <option key={exam} value={exam}>
                    {exam}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Previous SSB attempts">
              <input
                name="attempts"
                type="number"
                min={0}
                max={10}
                defaultValue={context.student.attempts ?? 0}
                className={inputClass}
              />
            </Field>
            <Field label="Recommended in a previous SSB?">
              <select
                name="recommended"
                defaultValue={context.student.recommended_before ? "yes" : "no"}
                className={inputClass}
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </Field>
            <Field label="SSB target date" hint="Your expected batch or conference date.">
              <input
                name="targetDate"
                type="date"
                defaultValue={context.student.target_date ?? ""}
                className={inputClass}
              />
            </Field>
            <Field label="Preferred mentorship focus">
              <select name="preference" defaultValue={context.student.mentorship_pref ?? ""} className={inputClass}>
                <option value="">No preference</option>
                {MENTORSHIP_PREFS.map((pref) => (
                  <option key={pref} value={pref}>
                    {pref}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-6">
            <p className="max-w-md text-xs leading-relaxed text-ink/50">
              You can update these details later from your account page. The free programme is
              already active on this account.
            </p>
            <div className="flex items-center gap-3">
              <Link href="/mentorship" className="text-sm font-semibold text-ink/60 hover:text-ink">
                Back
              </Link>
              <button type="submit" className={submitClass}>
                Save and open my dashboard
              </button>
            </div>
          </div>
        </form>
      </Container>
    </div>
  );
}
