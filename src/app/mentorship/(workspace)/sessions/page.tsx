import type { Metadata } from "next";
import { requireStudent } from "@/lib/mentorship/access";
import { getStudentSessions, isUpcomingSession } from "@/lib/mentorship/queries";
import { requestSession } from "@/lib/mentorship/actions/student";
import {
  Empty,
  Field,
  PageTitle,
  Panel,
  Pill,
  StatusPill,
  inputClass,
  submitClass,
  textareaClass,
} from "@/components/mentorship/ui";
import { formatDateTime, titleCase } from "@/lib/mentorship/constants";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Sessions | Learners Park", robots: { index: false } };

export default async function StudentSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ requested?: string; error?: string }>;
}) {
  const context = await requireStudent();
  const { requested, error } = await searchParams;
  const rows = await getStudentSessions(context.student.id);
  const supabase = await createClient();
  const { data: requests } = await supabase
    .from("session_requests")
    .select("id,topic,preferred_at,status,created_at")
    .eq("student_id", context.student.id)
    .order("created_at", { ascending: false })
    .limit(10);

  const upcoming = rows.filter((row) => isUpcomingSession(row.session));
  const past = rows.filter((row) => !row.session || row.session.status !== "scheduled");

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow="Live sessions"
        title="Your sessions"
        description="One-to-one and group sessions with your mentor. Join links appear here once a session is scheduled."
      />

      {requested && (
        <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">
          Request sent. Your mentor will confirm or suggest another time.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Upcoming">
            {upcoming.length ? (
              <ul className="space-y-3">
                {upcoming.map(({ session, attendance }) => (
                  <li key={session!.id} className="rounded-xl border border-ink/10 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-ink">{session!.title}</p>
                      <Pill tone="gold">{titleCase(session!.session_type)}</Pill>
                    </div>
                    <p className="mt-1 text-sm text-ink/60">
                      {formatDateTime(session!.starts_at)} – {formatDateTime(session!.ends_at).split(", ")[1]}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <StatusPill status={session!.status} />
                      {session!.meeting_link ? (
                        <a
                          href={session!.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-bold text-crimson hover:underline"
                        >
                          Join session
                        </a>
                      ) : (
                        <span className="text-xs text-ink/45">Meeting link will be shared by your mentor.</span>
                      )}
                      <span className="text-xs text-ink/45">Attendance: {attendance}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No upcoming sessions">
                {context.mentor ? "Request a session using the form." : "Sessions open once a mentor is assigned to you."}
              </Empty>
            )}
          </Panel>

          <Panel title="Session history">
            {past.length ? (
              <ul className="divide-y divide-ink/8">
                {past.slice(0, 12).map(({ session, attendance }) => (
                  <li key={session!.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{session!.title}</p>
                      <StatusPill status={session!.status} />
                    </div>
                    <p className="mt-1 text-xs text-ink/50">
                      {formatDateTime(session!.starts_at)} · attendance {attendance}
                    </p>
                    {session!.summary && <p className="mt-1 text-sm text-ink/60">{session!.summary}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink/55">Completed sessions will appear here with your mentor&apos;s summary.</p>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Request a session" description="Your mentor will confirm the slot.">
            {context.mentor ? (
              <form action={requestSession} className="space-y-4">
                <Field label="Topic">
                  <textarea name="topic" rows={3} required minLength={3} className={textareaClass} placeholder="e.g. Review my TAT stories before the next set" />
                </Field>
                <Field label="Preferred date and time (IST)">
                  <input type="datetime-local" name="preferredAt" className={inputClass} />
                </Field>
                <button type="submit" className={`${submitClass} w-full`}>
                  Send request
                </button>
              </form>
            ) : (
              <p className="text-sm text-ink/55">A mentor is required before you can request a session.</p>
            )}
          </Panel>

          <Panel title="My requests">
            {requests?.length ? (
              <ul className="space-y-3">
                {(requests as { id: string; topic: string; preferred_at: string | null; status: string; created_at: string }[]).map(
                  (request) => (
                    <li key={request.id} className="rounded-lg border border-ink/10 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-ink">{request.topic}</p>
                        <StatusPill status={request.status} />
                      </div>
                      <p className="mt-1 text-xs text-ink/50">
                        {request.preferred_at ? formatDateTime(request.preferred_at) : "No preferred time"}
                      </p>
                    </li>
                  ),
                )}
              </ul>
            ) : (
              <p className="text-sm text-ink/55">No requests yet.</p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
