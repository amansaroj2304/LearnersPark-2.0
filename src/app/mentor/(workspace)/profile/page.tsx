import { requireMentor } from "@/lib/mentorship/access";
import { updateMentorProfile } from "@/lib/mentorship/actions/mentor";
import { Field, PageTitle, Panel, StatusPill, inputClass, submitClass, textareaClass } from "@/components/mentorship/ui";
import { EXPERTISE_OPTIONS } from "@/lib/mentorship/constants";

export const instant = false;

export default async function MentorProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const mentor = await requireMentor();
  const profile = mentor.profile;

  return (
    <div className="space-y-6">
      <PageTitle
        eyebrow="Profile"
        title="Your mentor profile"
        description="Candidates see this information on their mentor page."
        action={<StatusPill status={profile.status} />}
      />
      {saved && (
        <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">Profile saved.</p>
      )}
      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>
      )}

      <Panel>
        <form action={updateMentorProfile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <input name="fullName" defaultValue={profile.full_name} className={inputClass} required />
            </Field>
            <Field label="Mobile">
              <input name="phone" inputMode="numeric" maxLength={10} defaultValue={profile.phone ?? ""} className={inputClass} />
            </Field>
            <Field label="Qualification">
              <input name="qualification" defaultValue={profile.qualification ?? ""} className={inputClass} />
            </Field>
            <Field label="Experience">
              <input name="experience" defaultValue={profile.experience ?? ""} className={inputClass} />
            </Field>
            <Field label="Student capacity">
              <input name="capacity" type="number" min={1} max={200} defaultValue={profile.capacity} className={inputClass} />
            </Field>
            <Field label="Email">
              <input readOnly value={profile.email} className={`${inputClass} bg-ink/5`} />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-bold tracking-[0.08em] text-ink/55 uppercase">Areas of expertise</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {EXPERTISE_OPTIONS.map((option) => (
                <label key={option} className="flex items-center gap-2 rounded-lg border border-ink/10 px-3 py-2 text-sm text-ink/75">
                  <input type="checkbox" name="expertise" value={option} defaultChecked={profile.expertise.includes(option)} className="accent-crimson" />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Biography">
            <textarea name="bio" rows={5} defaultValue={profile.bio ?? ""} className={textareaClass} />
          </Field>
          <div className="flex justify-end">
            <button type="submit" className={submitClass}>Save profile</button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
