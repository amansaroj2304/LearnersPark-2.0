import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMentor, mentorHasStudent } from "@/lib/mentorship/access";
import { createClient } from "@/lib/supabase/server";
import { getMessages } from "@/lib/mentorship/queries";
import { addMentorNote, mentorReply } from "@/lib/mentorship/actions/mentor";
import { PageTitle, Panel, StatusPill, Pill, Empty, inputClass, submitClass, textareaClass } from "@/components/mentorship/ui";
import { formatDate, formatDateTime, titleCase } from "@/lib/mentorship/constants";

export const instant = false;

export default async function MentorStudentDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const mentor = await requireMentor();

  if (!(await mentorHasStudent(mentor.profile.id, id))) notFound();

  const supabase = await createClient();
  const [{ data: student }, { data: submissions }, { data: notes }, messages] = await Promise.all([
    supabase
      .from("students")
      .select("id,student_id,full_name,email,mobile,exam,entry_type,attempts,target_date,mentorship_pref,recommended_before,account_status")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("submissions")
      .select("id,version,status,submitted_at,assignment:assignments(id,title,category)")
      .eq("student_id", id)
      .eq("is_latest", true)
      .order("submitted_at", { ascending: false }),
    supabase
      .from("mentor_notes")
      .select("id,note,created_at")
      .eq("mentor_id", mentor.profile.id)
      .eq("student_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
    getMessages(id, mentor.profile.id),
  ]);

  if (!student) notFound();
  const base = `/mentor/students/${id}`;

  return (
    <div className="space-y-6">
      <Link href="/mentor/students" className="text-xs font-semibold text-ink/55 hover:text-crimson">
        ← All mentees
      </Link>
      <PageTitle
        eyebrow="Candidate"
        title={student.full_name}
        description={`${student.student_id} · ${student.email} · ${student.mobile ?? "mobile not set"}`}
        action={<StatusPill status={student.account_status} />}
      />

      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <Panel title="Profile">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-ink/45">Exam</dt>
                <dd className="font-semibold text-ink">{student.exam ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/45">Entry</dt>
                <dd className="font-semibold text-ink">{titleCase(student.entry_type ?? "") || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/45">Attempts</dt>
                <dd className="font-semibold text-ink">{student.attempts}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/45">Recommended earlier</dt>
                <dd className="font-semibold text-ink">{student.recommended_before ? "Yes" : "No"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/45">Target date</dt>
                <dd className="font-semibold text-ink">{formatDate(student.target_date)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/45">Focus</dt>
                <dd className="font-semibold text-ink">{student.mentorship_pref ?? "—"}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Private mentor notes" description="Only you and programme administrators can read these.">
            <form action={addMentorNote} className="space-y-2">
              <input type="hidden" name="studentId" value={id} />
              <textarea name="note" rows={3} className={textareaClass} placeholder="Observation, pattern noticed, follow-up plan…" required minLength={10} />
              <div className="flex justify-end">
                <button type="submit" className={submitClass}>Save note</button>
              </div>
            </form>
            {notes?.length ? (
              <ul className="mt-4 space-y-3">
                {notes.map((note) => (
                  <li key={note.id} className="rounded-xl bg-[#f3f4eb] p-3">
                    <p className="text-sm whitespace-pre-line text-ink/75">{note.note}</p>
                    <p className="mt-1 text-[11px] text-ink/40">{formatDateTime(note.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-ink/45">No notes yet.</p>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Latest submissions">
            {submissions?.length ? (
              <ul className="divide-y divide-ink/8">
                {(submissions as unknown as { id: string; version: number; status: string; submitted_at: string; assignment: { id: string; title: string; category: string } | null }[]).map((submission) => (
                  <li key={submission.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-sm font-semibold text-ink">{submission.assignment?.title}</p>
                      <p className="text-xs text-ink/50">
                        {submission.assignment?.category.toUpperCase()} · v{submission.version} · {formatDateTime(submission.submitted_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill status={submission.status} />
                      {submission.status !== "evaluated" && (
                        <Link href={`/mentor/evaluations/${submission.id}`} className="text-xs font-bold text-crimson">
                          Evaluate
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No submissions yet">Your mentee has not submitted any practice yet.</Empty>
            )}
          </Panel>

          <Panel title="Messages" description="Messages are visible to the candidate and the programme team.">
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {messages.length ? (
                messages.map((message) => {
                  const mine = message.sender_id === mentor.userId;
                  return (
                    <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "bg-ink text-white" : "bg-[#f3f4eb] text-ink"}`}>
                        <p className="whitespace-pre-line">{message.body}</p>
                        <p className={`mt-1 text-[10px] ${mine ? "text-white/45" : "text-ink/40"}`}>
                          {formatDateTime(message.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-ink/45">No messages yet. Say hello and set expectations.</p>
              )}
            </div>
            <form action={mentorReply} className="mt-3 flex gap-2">
              <input type="hidden" name="studentId" value={id} />
              <input name="body" className={inputClass} placeholder="Write a message…" required minLength={2} />
              <button type="submit" className={submitClass}>Send</button>
            </form>
          </Panel>

          <div className="flex gap-2">
            <Pill tone="grey">Read-only academic record</Pill>
            <Pill tone="grey">Signed file links</Pill>
          </div>
          <p className="text-[11px] text-ink/40">
            Profile link: <span className="font-mono">{base}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
