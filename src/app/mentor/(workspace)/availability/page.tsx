import { requireMentor } from "@/lib/mentorship/access";
import { createClient } from "@/lib/supabase/server";
import { saveAvailability } from "@/lib/mentorship/actions/mentor";
import { PageTitle, Panel, submitClass } from "@/components/mentorship/ui";

export const instant = false;

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function MentorAvailabilityPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const mentor = await requireMentor();
  const supabase = await createClient();
  const { data } = await supabase
    .from("mentor_availability")
    .select("weekday,start_time,end_time")
    .eq("mentor_id", mentor.profile.id);

  const slots = new Map(
    ((data ?? []) as { weekday: number; start_time: string; end_time: string }[]).map((row) => [row.weekday, row]),
  );

  return (
    <div className="space-y-6">
      <PageTitle
        eyebrow="Availability"
        title="When can you take sessions?"
        description="Candidates see this when requesting a session. Times are in IST; one slot per weekday."
      />
      {saved && (
        <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">Availability saved.</p>
      )}
      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>
      )}
      <Panel>
        <form action={saveAvailability} className="space-y-3">
          {DAYS.map((day, index) => {
            const slot = slots.get(index);
            return (
              <div key={day} className="flex flex-wrap items-center gap-3 rounded-xl border border-ink/8 px-3 py-2.5">
                <label className="flex w-36 items-center gap-2 text-sm font-semibold text-ink">
                  <input type="checkbox" name={`day-${index}`} defaultChecked={Boolean(slot)} className="accent-crimson" />
                  {day}
                </label>
                <input
                  type="time"
                  name={`start-${index}`}
                  defaultValue={slot?.start_time?.slice(0, 5) ?? "18:00"}
                  className="h-9 rounded-lg border border-ink/15 bg-white px-2 text-sm"
                />
                <span className="text-xs text-ink/40">to</span>
                <input
                  type="time"
                  name={`end-${index}`}
                  defaultValue={slot?.end_time?.slice(0, 5) ?? "20:00"}
                  className="h-9 rounded-lg border border-ink/15 bg-white px-2 text-sm"
                />
              </div>
            );
          })}
          <div className="flex justify-end">
            <button type="submit" className={submitClass}>Save availability</button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
