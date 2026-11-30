import type { Metadata } from "next";
import Link from "next/link";
import { requireStudent } from "@/lib/mentorship/access";
import { getAssignmentsForStudent, getRoadmapForContext } from "@/lib/mentorship/queries";
import { Empty, PageTitle, Panel, Pill, Progress } from "@/components/mentorship/ui";
import { CATEGORY_LABEL, type Category } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = { title: "Preparation roadmap | Learners Park", robots: { index: false } };

export default async function RoadmapPage() {
  const context = await requireStudent();
  const premium = context.plan.tier === "premium";
  const [{ roadmap, steps }, assignments] = await Promise.all([
    getRoadmapForContext(context),
    getAssignmentsForStudent(context.student.id, premium),
  ]);

  const byCategory = new Map<string, { total: number; done: number }>();
  for (const assignment of assignments) {
    const entry = byCategory.get(assignment.category) ?? { total: 0, done: 0 };
    entry.total += 1;
    if (assignment.submission?.status === "evaluated") entry.done += 1;
    byCategory.set(assignment.category, entry);
  }

  const modules = Array.from(new Set(steps.map((step) => step.module)));
  const totalDone = assignments.filter((a) => a.submission?.status === "evaluated").length;

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow="Preparation roadmap"
        title={roadmap?.title ?? "Your preparation roadmap"}
        description={
          roadmap?.description ??
          "Your programme roadmap will appear here once it is configured for your plan."
        }
      />

      <Panel>
        <Progress value={assignments.length ? (totalDone / assignments.length) * 100 : 0} label="Evaluated assignments" />
        <p className="mt-2 text-xs text-ink/50">
          {totalDone} of {assignments.length} published assignments evaluated by a mentor.
        </p>
      </Panel>

      {!roadmap ? (
        <Empty title="No roadmap attached yet">
          An administrator has not attached a roadmap to {context.plan.program?.name ?? "your programme"}.
        </Empty>
      ) : (
        <div className="space-y-6">
          {modules.map((module, moduleIndex) => {
            const moduleSteps = steps.filter((step) => step.module === module);
            const categoryKey = Object.keys(CATEGORY_LABEL).find(
              (key) => CATEGORY_LABEL[key as Category].toLowerCase() === module.toLowerCase(),
            );
            const stats = categoryKey ? byCategory.get(categoryKey) : undefined;
            return (
              <section key={module} className="rounded-2xl border border-ink/10 bg-white">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink text-sm font-extrabold text-gold">
                      {String(moduleIndex + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-ink">{module}</h2>
                      <p className="text-xs text-ink/50">{moduleSteps.length} activities</p>
                    </div>
                  </div>
                  {stats && (
                    <Pill tone={stats.done === stats.total ? "green" : "grey"}>
                      {stats.done}/{stats.total} evaluated
                    </Pill>
                  )}
                </header>
                <ol className="divide-y divide-ink/8">
                  {moduleSteps.map((step) => (
                    <li key={step.id} className="flex flex-wrap items-start gap-4 px-5 py-4">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink">{step.title}</p>
                        {step.description && (
                          <p className="mt-1 text-sm leading-relaxed text-ink/60">{step.description}</p>
                        )}
                        {Array.isArray(step.resources) && step.resources.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {step.resources.map((resource) => (
                              <Link
                                key={resource.url}
                                href={resource.url}
                                className="rounded-md bg-ink/5 px-2 py-1 text-xs font-semibold text-ink/70 hover:bg-ink/10"
                              >
                                {resource.title}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                      {step.estimated_minutes && (
                        <span className="text-xs font-semibold text-ink/45">{step.estimated_minutes} min</span>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      )}

      <Panel title="Practice resources" description="Modules that already run on Learners Park.">
        <div className="flex flex-wrap gap-2">
          {[
            { label: "PPDT practice", href: "/ppdt" },
            { label: "TAT sets", href: "/tat" },
            { label: "WAT sets", href: "/wat" },
            { label: "SRT sets", href: "/srt" },
            { label: "SSB test notes", href: "/ssb" },
            { label: "Daily drills", href: "/dossier" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-ink/15 px-3 py-2 text-sm font-semibold text-ink/75 hover:border-crimson hover:text-crimson"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  );
}
