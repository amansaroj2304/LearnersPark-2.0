import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMentorContext } from "@/lib/mentorship/access";
import { applyAsMentor } from "@/lib/mentorship/actions/mentor";
import { Field, inputClass, submitClass, textareaClass } from "@/components/mentorship/ui";
import { EXPERTISE_OPTIONS } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = {
  title: "Apply to mentor | Learners Park",
  description: "Apply to guide SSB aspirants as a Learners Park mentorship mentor.",
};

export default async function MentorApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login?next=/mentor/apply");

  const mentor = await getMentorContext();
  if (mentor) redirect("/mentor");

  return (
    <div className="bg-bg-light">
      <div className="mx-auto max-w-3xl px-5 py-16 sm:py-20">
        <p className="text-[11px] font-bold tracking-[0.2em] text-olive-deep uppercase">Mentor programme</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold text-ink">Guide the next batch of officers</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink/65">
          Mentors review written and spoken practice, run one-to-one sessions and give candidates
          honest, developmental feedback. Every application is reviewed by the programme team before
          you are assigned students.
        </p>

        {error && (
          <p className="mt-6 rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">
            {error}
          </p>
        )}

        <form action={applyAsMentor} className="mt-8 space-y-5 rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <input name="fullName" className={inputClass} required minLength={3} />
            </Field>
            <Field label="Mobile">
              <input name="phone" inputMode="numeric" maxLength={10} className={inputClass} required />
            </Field>
            <Field label="Qualification">
              <input name="qualification" className={inputClass} placeholder="e.g. B.Tech, ex-NDA" required />
            </Field>
            <Field label="Experience">
              <input name="experience" className={inputClass} placeholder="e.g. 6 years mentoring aspirants" />
            </Field>
            <Field label="Student capacity">
              <input name="capacity" type="number" min={1} max={200} defaultValue={25} className={inputClass} />
            </Field>
            <Field label="Email">
              <input readOnly value={data.claims.email ?? ""} className={`${inputClass} bg-ink/5`} />
            </Field>
          </div>

          <fieldset>
            <legend className="mb-2 text-xs font-bold tracking-[0.08em] text-ink/55 uppercase">Areas of expertise</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {EXPERTISE_OPTIONS.map((option) => (
                <label key={option} className="flex items-center gap-2 rounded-lg border border-ink/10 px-3 py-2 text-sm text-ink/75">
                  <input type="checkbox" name="expertise" value={option} className="accent-crimson" />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>

          <Field label="Professional biography">
            <textarea name="bio" rows={5} className={textareaClass} placeholder="Your service background, assessment experience and mentoring approach." required minLength={40} />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink/50">
              By applying you accept the mentor code of conduct and data-handling rules.
            </p>
            <button type="submit" className={submitClass}>
              Submit application
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-ink/50">
          Already approved? <Link href="/mentor" className="font-semibold text-crimson">Open your workspace</Link>
        </p>
      </div>
    </div>
  );
}
