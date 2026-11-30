import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMentor } from "@/lib/mentorship/access";
import { createClient } from "@/lib/supabase/server";
import { markAttendance, updateSession } from "@/lib/mentorship/actions/mentor";
import { Field, PageTitle, Panel, StatusPill, textareaClass } from "@/components/mentorship/ui";
import { formatDateTime, titleCase } from "@/lib/mentorship/constants";

export const instant = false;

export default async function MentorSessionDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mentor = await requireMentor();
  const supabase = await createClient();

  const { data: session } = await supabase
    .from("sessions")
    .select(
      "id,title,session_type,starts_at,ends_at,meeting_link,status,summary,created_by,session_participants(student_id,attendance,marked_at,student:students(id,full_name,student_id))",
    )
    .eq("id", id)
    .eq("mentor_id", mentor.profile.id)
    .maybeSingle();

  if (!session) notFound();

  const participants = (session.session_participants ?? []) as unknown as {
    student_id: string;
    attendance: string;
    marked_at: string | null;
    student: { id: string; full_name: string; student_id: string } | null;
  }[];

  return (
    <div className="space-y-6">
      <Link href="/mentor/sessions" className="text-xs font-semibold text-ink/55 hover:text-crimson">
        ← All sessions
      </Link>
      <PageTitle
        eyebrow={titleCase(session.session_type)}
        title={session.title}
        description={`${formatDateTime(session.starts_at)} → ${formatDateTime(session.ends_at)}`}
        action={<StatusPill status={session.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Attendance">
          {participants.length ? (
            <ul className="divide-y divide-ink/8">
              {participants.map((participant) => (
                <li key={participant.student_id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold text-ink">{participant.student?.full_name}</p>
                    <p className="font-mono text-[11px] text-ink/45">{participant.student?.student_id}</p>
                  </div>
                  <form action={markAttendance} className="flex items-center gap-2">
                    <input type="hidden" name="sessionId" value={session.id} />
                    <input type="hidden" name="studentId" value={participant.student_id} />
                    <select name="attendance" defaultValue={participant.attendance} className="h-9 rounded-lg border border-ink/15 bg-white px-2 text-xs">
                      <option value="pending">Pending</option>
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                    </select>
                    <button className="rounded-lg bg-ink px-3 py-1.5 text-xs font-bold text-white">Save</button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink/50">No participants.</p>
          )}
        </Panel>

        <div className="space-y-4">
          {session.meeting_link && (
            <Panel title="Meeting link">
              <a href={session.meeting_link} target="_blank" rel="noreferrer" className="break-all text-sm font-semibold text-crimson underline">
                {session.meeting_link}
              </a>
            </Panel>
          )}
          <Panel title="Complete session">
            <form action={updateSession} className="space-y-3">
              <input type="hidden" name="sessionId" value={session.id} />
              <input type="hidden" name="action" value="complete" />
              <Field label="Session summary">
                <textarea name="summary" rows={4} defaultValue={session.summary ?? ""} className={textareaClass} placeholder="Themes discussed, exercises run, follow-up for the group…" />
              </Field>
              <button className="w-full rounded-lg bg-crimson px-4 py-2.5 text-sm font-bold text-white">Mark completed</button>
            </form>
            {session.status === "scheduled" && (
              <form action={updateSession} className="mt-2">
                <input type="hidden" name="sessionId" value={session.id} />
                <input type="hidden" name="action" value="cancel" />
                <button className="w-full rounded-lg border border-ink/15 px-4 py-2 text-xs font-bold text-ink/65">Cancel session</button>
              </form>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
