import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, ClipboardList, MessageSquare, Target } from "lucide-react";
import { requireStudent } from "@/lib/mentorship/access";
import {
  getAnnouncements,
  getAssignmentsForStudent,
  getStudentSessions,
  getStudentEvaluations,
} from "@/lib/mentorship/queries";
import {
  Empty,
  InternalMetricNote,
  Panel,
  PageTitle,
  Pill,
  Progress,
  StatTile,
  StatusPill,
  ActionLink,
} from "@/components/mentorship/ui";
import { CATEGORY_LABEL, formatDate, formatDateTime, type Category } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = { title: "Mentorship overview | Learners Park", robots: { index: false } };

export default async function StudentDashboard() {
  const context = await requireStudent();
  const premium = context.plan.tier === "premium";

  const [assignments, sessions, evaluations, announcements] = await Promise.all([
    getAssignmentsForStudent(context.student.id, premium),
    getStudentSessions(context.student.id),
    getStudentEvaluations(context.student.id),
    getAnnouncements(context.subscriptions.map((sub) => sub.program?.id ?? "").filter(Boolean)),
  ]);

  const completed = assignments.filter((a) => a.submission?.status === "evaluated").length;
  const pendingFeedback = assignments.filter(
    (a) => a.submission && a.submission.status !== "evaluated",
  ).length;
  const completion = assignments.length ? (completed / assignments.length) * 100 : 0;

  const upcoming = sessions
    .filter((row) => row.session && row.session.status === "scheduled")
    .sort((a, b) => (a.session!.starts_at > b.session!.starts_at ? 1 : -1));

  const nextDue = assignments
    .filter((a) => !a.submission && a.due_at)
    .sort((a, b) => (a.due_at! > b.due_at! ? 1 : -1))
    .slice(0, 3);

  const recentEvaluations = evaluations.filter((row) => (row.evaluations ?? []).length > 0).slice(0, 2);

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow={`Welcome back, ${(context.student.full_name || "candidate").split(" ")[0]}`}
        title="Your mentorship dashboard"
        description={`${context.plan.program?.name ?? "Free programme"}${
          context.plan.expiresAt ? ` · renews ${formatDate(context.plan.expiresAt)}` : ""
        }${context.mentor ? ` · mentor ${context.mentor.fullName}` : " · no mentor assigned yet"}`}
        action={<ActionLink href="/mentorship/assignments">Open assignments</ActionLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Assignments" value={assignments.length} hint="Published for your programme" />
        <StatTile label="Completed" value={completed} hint="Evaluated by a mentor" />
        <StatTile label="Upcoming sessions" value={upcoming.length} hint="Scheduled with your mentor" />
        <StatTile label="Pending feedback" value={pendingFeedback} hint="Submitted, awaiting evaluation" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Panel title="My preparation" description="Overall task completion across your published assignments.">
          <Progress value={completion} label="Tasks completed" />
          <InternalMetricNote className="mt-4" />
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-ink/10 bg-[#fafaf4] p-4">
              <p className="flex items-center gap-2 text-xs font-bold tracking-[0.1em] text-ink/50 uppercase">
                <Target className="h-3.5 w-3.5" /> Target SSB
              </p>
              <p className="mt-2 text-lg font-extrabold text-ink">{formatDate(context.student.target_date)}</p>
              <p className="mt-1 text-xs text-ink/50">
                {context.student.exam ?? "Exam not set"} · {context.student.attempts} previous attempt
                {context.student.attempts === 1 ? "" : "s"}
              </p>
            </div>
            <div className="rounded-xl border border-ink/10 bg-[#fafaf4] p-4">
              <p className="flex items-center gap-2 text-xs font-bold tracking-[0.1em] text-ink/50 uppercase">
                <ClipboardList className="h-3.5 w-3.5" /> Next up
              </p>
              <p className="mt-2 text-lg font-extrabold text-ink">
                {nextDue.length ? formatDate(nextDue[0].due_at) : "Nothing due"}
              </p>
              <p className="mt-1 truncate text-xs text-ink/50">
                {nextDue.length ? nextDue[0].title : "Pick any assignment from your roadmap."}
              </p>
            </div>
          </div>
        </Panel>

        <Panel
          title="My mentor"
          action={
            context.mentor ? (
              <Link href="/mentorship/mentor" className="text-xs font-bold text-crimson hover:underline">
                Open
              </Link>
            ) : undefined
          }
        >
          {context.mentor ? (
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-lg font-extrabold text-gold">
                  {context.mentor.fullName.slice(0, 1)}
                </span>
                <div>
                  <p className="font-bold text-ink">{context.mentor.fullName}</p>
                  <p className="text-xs text-ink/55">{context.mentor.expertise.join(" · ") || "SSB mentor"}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-ink/60">
                {context.mentor.bio ?? "Your mentor will introduce themselves in your first session."}
              </p>
              <div className="mt-4 flex gap-2">
                <ActionLink href="/mentorship/mentor" variant="outline" className="flex-1">
                  <MessageSquare className="h-4 w-4" /> Message
                </ActionLink>
                <ActionLink href="/mentorship/sessions" variant="primary" className="flex-1">
                  <CalendarClock className="h-4 w-4" /> Book
                </ActionLink>
              </div>
            </div>
          ) : (
            <Empty title={premium ? "Mentor allocation in progress" : "No personal mentor on the free plan"}>
              {premium
                ? "The programme team is matching you with a mentor. You will be notified as soon as the assignment is made."
                : "Free candidates use the group roadmap and announcements. Upgrade to get a dedicated mentor and individual evaluation."}
              {!premium && (
                <div className="mt-4">
                  <ActionLink href="/mentorship/plans">See premium plans</ActionLink>
                </div>
              )}
            </Empty>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Panel title="Due next" description="Assignments waiting for your submission.">
          {nextDue.length ? (
            <ul className="divide-y divide-ink/8">
              {nextDue.map((assignment) => (
                <li key={assignment.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      href={`/mentorship/assignments/${assignment.id}`}
                      className="truncate text-sm font-semibold text-ink hover:text-crimson"
                    >
                      {assignment.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-ink/50">
                      {CATEGORY_LABEL[assignment.category as Category]} · due {formatDate(assignment.due_at)}
                    </p>
                  </div>
                  <Pill tone={assignment.access_tier === "premium" ? "gold" : "grey"}>
                    {assignment.access_tier}
                  </Pill>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No pending deadlines">Your next assignment will appear here when it is published.</Empty>
          )}
        </Panel>

        <Panel title="Upcoming sessions">
          {upcoming.length ? (
            <ul className="space-y-3">
              {upcoming.slice(0, 3).map(({ session }) => (
                <li key={session!.id} className="rounded-xl border border-ink/10 p-4">
                  <p className="text-sm font-bold text-ink">{session!.title}</p>
                  <p className="mt-1 text-xs text-ink/55">{formatDateTime(session!.starts_at)}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <StatusPill status={session!.status} />
                    {session!.meeting_link && (
                      <a
                        href={session!.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-crimson hover:underline"
                      >
                        Join link
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No sessions scheduled">
              {context.mentor ? "Request a session from the Sessions page." : "Sessions are available on premium plans."}
            </Empty>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Latest feedback"
          action={
            <Link href="/mentorship/performance" className="text-xs font-bold text-crimson hover:underline">
              All evaluations
            </Link>
          }
        >
          {recentEvaluations.length ? (
            <ul className="space-y-4">
              {recentEvaluations.map((row) => {
                const evaluation = row.evaluations[0];
                return (
                  <li key={row.id} className="rounded-xl border border-ink/10 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-bold text-ink">{row.assignment?.title}</p>
                      <Pill tone="gold">{evaluation.overall_rating ?? "—"}/10</Pill>
                    </div>
                    <p className="mt-2 line-clamp-3 text-sm text-ink/65">{evaluation.summary}</p>
                    <p className="mt-2 text-xs text-ink/45">
                      {evaluation.mentor?.full_name} · {formatDate(evaluation.created_at)}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="No evaluations yet">
              Submit an assignment and your mentor&apos;s feedback will appear here.
            </Empty>
          )}
        </Panel>

        <Panel title="Announcements">
          {announcements.length ? (
            <ul className="space-y-4">
              {announcements.slice(0, 3).map((announcement) => (
                <li key={announcement.id}>
                  <p className="text-sm font-bold text-ink">{announcement.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-ink/60">{announcement.body}</p>
                  <p className="mt-1 text-xs text-ink/40">{formatDate(announcement.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No announcements">Programme updates will appear here.</Empty>
          )}
        </Panel>
      </div>

      <div className="flex justify-end">
        <Link href="/mentorship/roadmap" className="inline-flex items-center gap-2 text-sm font-bold text-crimson hover:underline">
          View the full preparation roadmap <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
