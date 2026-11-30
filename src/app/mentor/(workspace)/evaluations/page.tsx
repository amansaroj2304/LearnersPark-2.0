import Link from "next/link";
import { requireMentor } from "@/lib/mentorship/access";
import { getEvaluationQueue } from "@/lib/mentorship/queries";
import { Empty, PageTitle, Panel, StatusPill } from "@/components/mentorship/ui";
import { formatDateTime } from "@/lib/mentorship/constants";

export const instant = false;

export default async function MentorEvaluationsPage() {
  const mentor = await requireMentor();
  const queue = await getEvaluationQueue(mentor.profile.id);
  const pending = queue.filter((row) => (row.evaluations ?? []).length === 0 || row.status === "submitted");
  const done = queue.filter((row) => !pending.includes(row));

  return (
    <div className="space-y-6">
      <PageTitle
        eyebrow="Evaluations"
        title="Feedback queue"
        description="Review practice submissions and publish developmental feedback. Only the latest version of each submission is shown."
      />

      <Panel title={`Awaiting feedback (${pending.length})`}>
        {pending.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs font-bold tracking-[0.08em] text-ink/45 uppercase">
                  <th className="py-2">Candidate</th>
                  <th className="py-2">Assignment</th>
                  <th className="py-2">Version</th>
                  <th className="py-2">Submitted</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {pending.map((row) => (
                  <tr key={row.id} className="border-b border-ink/6 last:border-0">
                    <td className="py-3">
                      <p className="font-semibold text-ink">{row.student?.full_name}</p>
                      <p className="font-mono text-xs text-ink/45">{row.student?.student_id}</p>
                    </td>
                    <td className="py-3 text-ink/75">
                      {row.assignment?.title}
                      <span className="block text-xs text-ink/45">{row.assignment?.category.toUpperCase()}</span>
                    </td>
                    <td className="py-3 text-ink/60">v{row.version}</td>
                    <td className="py-3 text-ink/60">{formatDateTime(row.submitted_at)}</td>
                    <td className="py-3 text-right">
                      <Link href={`/mentor/evaluations/${row.id}`} className="text-xs font-bold text-crimson">
                        Evaluate
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Queue is clear">New submissions from your mentees will appear here.</Empty>
        )}
      </Panel>

      <Panel title="Recently evaluated">
        {done.length ? (
          <ul className="divide-y divide-ink/8">
            {done.slice(0, 20).map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-semibold text-ink">{row.assignment?.title}</p>
                  <p className="text-xs text-ink/50">
                    {row.student?.full_name} · v{row.version} · {formatDateTime(row.submitted_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill status={row.status} />
                  <Link href={`/mentor/evaluations/${row.id}`} className="text-xs font-bold text-ink/60">
                    View
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink/50">No evaluations published yet.</p>
        )}
      </Panel>
    </div>
  );
}
