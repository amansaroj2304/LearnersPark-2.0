import type { Metadata } from "next";
import { requireStudent } from "@/lib/mentorship/access";
import { getAssignmentsForStudent, getStudentEvaluations } from "@/lib/mentorship/queries";
import { Empty, InternalMetricNote, PageTitle, Panel, Pill, Progress } from "@/components/mentorship/ui";
import { CATEGORY_LABEL, formatDate, type Category } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = { title: "My performance | Learners Park", robots: { index: false } };

export default async function PerformancePage() {
  const context = await requireStudent();
  const premium = context.plan.tier === "premium";
  const [evaluations, assignments] = await Promise.all([
    getStudentEvaluations(context.student.id),
    getAssignmentsForStudent(context.student.id, premium),
  ]);

  const evaluated = evaluations.filter((row) => (row.evaluations ?? []).length > 0);

  const criterionAverages = new Map<string, { total: number; count: number; category: string }>();
  for (const row of evaluated) {
    for (const score of row.evaluations[0].evaluation_scores ?? []) {
      const label = score.criterion?.label;
      const category = score.criterion?.category ?? "";
      if (!label) continue;
      const entry = criterionAverages.get(label) ?? { total: 0, count: 0, category };
      entry.total += score.score;
      entry.count += 1;
      criterionAverages.set(label, entry);
    }
  }
  const criteria = Array.from(criterionAverages.entries())
    .map(([label, value]) => ({ label, average: value.total / value.count, category: value.category }))
    .sort((a, b) => b.average - a.average);

  const overalls = evaluated.map((row) => row.evaluations[0].overall_rating ?? 0).filter(Boolean);
  const latestOverall = overalls[0];
  const firstOverall = overalls[overalls.length - 1];
  const completed = assignments.filter((a) => a.submission?.status === "evaluated").length;

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow="My performance"
        title="Progress, not prediction"
        description="A record of your practice, mentor observations and improvement over time. Scores are internal learning metrics."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <p className="text-[11px] font-bold tracking-[0.14em] text-ink/45 uppercase">Evaluations</p>
          <p className="mt-2 text-3xl font-extrabold text-ink">{evaluated.length}</p>
          <p className="mt-1 text-xs text-ink/50">Mentor-reviewed submissions</p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <p className="text-[11px] font-bold tracking-[0.14em] text-ink/45 uppercase">Latest overall</p>
          <p className="mt-2 text-3xl font-extrabold text-ink">{latestOverall ? `${latestOverall}/10` : "—"}</p>
          <p className="mt-1 text-xs text-ink/50">
            {firstOverall && overalls.length > 1
              ? `First evaluation was ${firstOverall}/10`
              : "Awaiting your first evaluation"}
          </p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <p className="text-[11px] font-bold tracking-[0.14em] text-ink/45 uppercase">Completion</p>
          <p className="mt-2 text-3xl font-extrabold text-ink">
            {assignments.length ? Math.round((completed / assignments.length) * 100) : 0}%
          </p>
          <p className="mt-1 text-xs text-ink/50">
            {completed} of {assignments.length} assignments
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Panel title="Category averages" description="Average mentor score per criterion (1–5).">
          {criteria.length ? (
            <ul className="space-y-3">
              {criteria.map((criterion) => (
                <li key={criterion.label}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-semibold text-ink/75">{criterion.label}</span>
                    <span className="font-bold tabular-nums text-ink">{criterion.average.toFixed(1)}/5</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
                    <div className="h-full rounded-full bg-olive-deep" style={{ width: `${(criterion.average / 5) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No scores yet">Criterion scores appear after your first mentor evaluation.</Empty>
          )}
          <InternalMetricNote className="mt-4" />
        </Panel>

        <Panel title="Completion by module">
          <ul className="space-y-4">
            {(Object.keys(CATEGORY_LABEL) as Category[]).map((category) => {
              const moduleAssignments = assignments.filter((a) => a.category === category);
              const done = moduleAssignments.filter((a) => a.submission?.status === "evaluated").length;
              return (
                <li key={category}>
                  <Progress
                    value={moduleAssignments.length ? (done / moduleAssignments.length) * 100 : 0}
                    label={CATEGORY_LABEL[category]}
                  />
                  <p className="mt-1 text-xs text-ink/45">
                    {done}/{moduleAssignments.length} evaluated
                  </p>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="Evaluation history" description="Newest first. Every evaluation keeps its mentor and date.">
        {evaluated.length ? (
          <ol className="space-y-4">
            {evaluated.map((row) => {
              const evaluation = row.evaluations[0];
              return (
                <li key={row.id} className="rounded-xl border border-ink/10 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-ink">{row.assignment?.title}</p>
                      <p className="text-xs text-ink/50">
                        {evaluation.mentor?.full_name} · {formatDate(evaluation.created_at)} · version {row.version}
                      </p>
                    </div>
                    <Pill tone="gold">Overall {evaluation.overall_rating ?? "—"}/10</Pill>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink/70">{evaluation.summary}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {evaluation.strengths && (
                      <div className="rounded-lg bg-[#2f9e5b]/8 p-3 text-sm text-ink/70">
                        <span className="block text-[10px] font-bold tracking-[0.1em] text-[#256e42] uppercase">Strengths</span>
                        {evaluation.strengths}
                      </div>
                    )}
                    {evaluation.improvements && (
                      <div className="rounded-lg bg-gold/10 p-3 text-sm text-ink/70">
                        <span className="block text-[10px] font-bold tracking-[0.1em] text-[#7d5f10] uppercase">Improve</span>
                        {evaluation.improvements}
                      </div>
                    )}
                  </div>
                  {evaluation.next_activities && (
                    <p className="mt-3 text-sm text-ink/60">
                      <strong className="text-ink/75">Next activities:</strong> {evaluation.next_activities}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <Empty title="No evaluations yet">Submit an assignment to receive your first mentor evaluation.</Empty>
        )}
      </Panel>
    </div>
  );
}
