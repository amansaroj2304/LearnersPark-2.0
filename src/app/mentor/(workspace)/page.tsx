import Link from "next/link";
import { requireMentor } from "@/lib/mentorship/access";
import { createClient } from "@/lib/supabase/server";
import { getEvaluationQueue, getMentorStudents } from "@/lib/mentorship/queries";
import { ActionLink, Empty, PageTitle, Panel, StatTile, StatusPill } from "@/components/mentorship/ui";
import { formatDateTime } from "@/lib/mentorship/constants";

export const instant = false;

export default async function MentorDashboard({
  searchParams,
}: {
  searchParams: Promise<{ applied?: string; error?: string }>;
}) {
  const mentor = await requireMentor();
  const { applied, error } = await searchParams;
  const supabase = await createClient();

  const [students, queue, { data: sessions }] = await Promise.all([
    getMentorStudents(mentor.profile.id),
    getEvaluationQueue(mentor.profile.id),
    supabase
      .from("sessions")
      .select("id,title,session_type,starts_at,status")
      .eq("mentor_id", mentor.profile.id)
      .eq("status", "scheduled")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(6),
  ]);

  const pending = queue.filter((row) => row.status === "submitted" || (row.evaluations ?? []).length === 0);

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow="Mentor workspace"
        title={`Welcome, ${mentor.profile.full_name.split(" ")[0]}`}
        description="Your mentees, submissions waiting for feedback and upcoming practice sessions."
        action={<ActionLink href="/mentor/sessions">Schedule a session</ActionLink>}
      />

      {applied && (
        <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">
          Application received. The programme team will review it and approve your account.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Active mentees" value={students.length} hint={`Capacity ${mentor.profile.capacity}`} />
        <StatTile label="Awaiting feedback" value={pending.length} hint="Latest submissions" />
        <StatTile
          label="Upcoming sessions"
          value={(sessions ?? []).length}
          hint={sessions?.length ? formatDateTime(sessions[0].starts_at) : "Nothing scheduled"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Evaluation queue" description="Feedback is developmental — never an official SSB assessment." action={<Link href="/mentor/evaluations" className="text-xs font-bold text-crimson">Open queue</Link>}>
          {pending.length ? (
            <ul className="divide-y divide-ink/8">
              {pending.slice(0, 5).map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{row.assignment?.title}</p>
                    <p className="text-xs text-ink/55">
                      {row.student?.full_name} · v{row.version} · {formatDateTime(row.submitted_at)}
                    </p>
                  </div>
                  <Link href={`/mentor/evaluations/${row.id}`} className="shrink-0 text-xs font-bold text-crimson">
                    Evaluate
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Nothing waiting">New submissions from your mentees will appear here.</Empty>
          )}
        </Panel>

        <Panel title="Upcoming sessions" action={<Link href="/mentor/sessions" className="text-xs font-bold text-crimson">All sessions</Link>}>
          {sessions?.length ? (
            <ul className="divide-y divide-ink/8">
              {sessions.map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold text-ink">{session.title}</p>
                    <p className="text-xs text-ink/55">{formatDateTime(session.starts_at)}</p>
                  </div>
                  <StatusPill status={session.status} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No sessions scheduled">Create a one-to-one or group practice session.</Empty>
          )}
        </Panel>
      </div>

      <Panel title="My mentees" action={<Link href="/mentor/students" className="text-xs font-bold text-crimson">Manage</Link>}>
        {students.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {students.slice(0, 4).map((row) =>
              row.student ? (
                <Link
                  key={row.id}
                  href={`/mentor/students/${row.student.id}`}
                  className="rounded-2xl border border-ink/10 p-4 transition hover:border-crimson/40"
                >
                  <p className="text-sm font-bold text-ink">{row.student.full_name}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink/45">{row.student.student_id}</p>
                  <p className="mt-2 text-xs text-ink/60">
                    {row.student.exam ?? "Exam not set"} · {row.student.attempts} attempt{row.student.attempts === 1 ? "" : "s"}
                  </p>
                </Link>
              ) : null,
            )}
          </div>
        ) : (
          <Empty title="No mentees yet">The programme team assigns students once your account is approved.</Empty>
        )}
      </Panel>
    </div>
  );
}
