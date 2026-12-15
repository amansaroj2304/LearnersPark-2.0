import Link from "next/link";
import { requireMentor } from "@/lib/mentorship/access";
import { createClient } from "@/lib/supabase/server";
import { getMentorStudents } from "@/lib/mentorship/queries";
import { createSession, decideSessionRequest } from "@/lib/mentorship/actions/mentor";
import { Empty, Field, PageTitle, Panel, StatusPill, inputClass, submitClass } from "@/components/mentorship/ui";
import { formatDateTime, titleCase } from "@/lib/mentorship/constants";

export const instant = false;

export default async function MentorSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  const mentor = await requireMentor();
  const { error, created } = await searchParams;
  const supabase = await createClient();

  const [{ data: sessions }, { data: requests }, students] = await Promise.all([
    supabase
      .from("sessions")
      .select("id,title,session_type,starts_at,ends_at,status,meeting_link,session_participants(attendance)")
      .eq("mentor_id", mentor.profile.id)
      .order("starts_at", { ascending: false })
      .limit(50),
    supabase
      .from("session_requests")
      .select("id,student_id,topic,preferred_at,note,status,created_at,student:students(full_name,student_id)")
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    getMentorStudents(mentor.profile.id),
  ]);

  return (
    <div className="space-y-6">
      <PageTitle
        eyebrow="Sessions"
        title="Practice sessions"
        description="Run one-to-one or group practice, mark attendance and share meeting links. Candidates receive a notification when a session is scheduled."
      />

      {created && (
        <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">
          Session scheduled and candidates notified.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Session history">
          {sessions?.length ? (
            <ul className="divide-y divide-ink/8">
              {(sessions as unknown as {
                id: string;
                title: string;
                session_type: string;
                starts_at: string;
                ends_at: string;
                status: string;
                session_participants: { attendance: string }[];
              }[]).map((session) => {
                const present = session.session_participants.filter((row) => row.attendance === "present").length;
                return (
                  <li key={session.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{session.title}</p>
                      <p className="text-xs text-ink/50">
                        {titleCase(session.session_type)} · {formatDateTime(session.starts_at)} · {present}/
                        {session.session_participants.length} present
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StatusPill status={session.status} />
                      <Link href={`/mentor/sessions/${session.id}`} className="text-xs font-bold text-crimson">
                        Open
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="No sessions yet">Schedule your first practice session.</Empty>
          )}
        </Panel>

        <Panel title="Schedule a session">
          <form action={createSession} className="space-y-3">
            <Field label="Title">
              <input name="title" className={inputClass} placeholder="GD practice — current affairs" required minLength={3} />
            </Field>
            <Field label="Type">
              <select name="type" className={inputClass} defaultValue="one_to_one">
                <option value="one_to_one">One to one</option>
                <option value="group">Group</option>
                <option value="mock">Mock SSB</option>
                <option value="pi">Personal interview</option>
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts (IST)">
                <input name="startsAt" type="datetime-local" className={inputClass} required />
              </Field>
              <Field label="Ends (IST)">
                <input name="endsAt" type="datetime-local" className={inputClass} required />
              </Field>
            </div>
            <Field label="Meeting link">
              <input name="meetingLink" type="url" className={inputClass} placeholder="https://meet.google.com/…" />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-xs font-bold tracking-[0.08em] text-ink/55 uppercase">Students</legend>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-ink/10 p-2">
                {students.map((row) =>
                  row.student ? (
                    <label key={row.id} className="flex items-center gap-2 rounded px-1 py-1 text-sm text-ink/75">
                      <input type="checkbox" name="students" value={row.student.id} className="accent-crimson" />
                      {row.student.full_name}
                      <span className="font-mono text-[10px] text-ink/40">{row.student.student_id}</span>
                    </label>
                  ) : null,
                )}
                {!students.length && <p className="text-xs text-ink/45">No mentees assigned yet.</p>}
              </div>
            </fieldset>
            <button type="submit" className={`${submitClass} w-full`}>Schedule session</button>
          </form>
        </Panel>
      </div>

      <Panel title="Pending session requests">
        {requests?.length ? (
          <ul className="divide-y divide-ink/8">
            {(requests as unknown as {
              id: string;
              topic: string;
              preferred_at: string;
              note: string | null;
              student: { full_name: string; student_id: string } | null;
            }[]).map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-semibold text-ink">{request.topic}</p>
                  <p className="text-xs text-ink/55">
                    {request.student?.full_name} ({request.student?.student_id}) · prefers {formatDateTime(request.preferred_at)}
                  </p>
                  {request.note && <p className="mt-1 text-xs text-ink/60">“{request.note}”</p>}
                </div>
                <div className="flex gap-2">
                  <form action={decideSessionRequest}>
                    <input type="hidden" name="requestId" value={request.id} />
                    <input type="hidden" name="decision" value="approve" />
                    <button className="rounded-lg bg-crimson px-3 py-1.5 text-xs font-bold text-white">Approve</button>
                  </form>
                  <form action={decideSessionRequest}>
                    <input type="hidden" name="requestId" value={request.id} />
                    <input type="hidden" name="decision" value="decline" />
                    <button className="rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-bold text-ink/70">Decline</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink/50">No pending requests.</p>
        )}
      </Panel>
    </div>
  );
}
