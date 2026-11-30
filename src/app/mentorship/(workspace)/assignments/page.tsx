import type { Metadata } from "next";
import Link from "next/link";
import { requireStudent } from "@/lib/mentorship/access";
import { getAssignmentsForStudent } from "@/lib/mentorship/queries";
import { Empty, PageTitle, Pill, StatusPill, ActionLink } from "@/components/mentorship/ui";
import { CATEGORIES, CATEGORY_LABEL, formatDate, type Category } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = { title: "Assignments | Learners Park", robots: { index: false } };

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; status?: string; error?: string }>;
}) {
  const context = await requireStudent();
  const params = await searchParams;
  const premium = context.plan.tier === "premium";
  const all = await getAssignmentsForStudent(context.student.id, premium);

  const filtered = all.filter((assignment) => {
    if (params.category && params.category !== "all" && assignment.category !== params.category) return false;
    if (params.status === "pending" && assignment.submission) return false;
    if (params.status === "submitted" && assignment.submission?.status !== "submitted") return false;
    if (params.status === "evaluated" && assignment.submission?.status !== "evaluated") return false;
    return true;
  });

  const counts = {
    pending: all.filter((a) => !a.submission).length,
    submitted: all.filter((a) => a.submission?.status === "submitted").length,
    evaluated: all.filter((a) => a.submission?.status === "evaluated").length,
  };

  const query = (patch: Record<string, string>) => {
    const search = new URLSearchParams();
    const merged = { category: params.category ?? "all", status: params.status ?? "all", ...patch };
    if (merged.category !== "all") search.set("category", merged.category);
    if (merged.status !== "all") search.set("status", merged.status);
    const suffix = search.toString();
    return suffix ? `/mentorship/assignments?${suffix}` : "/mentorship/assignments";
  };

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow="Assignments"
        title="Practise, submit, get feedback"
        description="Every submission keeps its version, timestamp and mentor evaluation. Resubmission is opened by your mentor when further practice is needed."
      />

      {params.error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">
          {params.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: `All (${all.length})` },
          { key: "pending", label: `Pending (${counts.pending})` },
          { key: "submitted", label: `Awaiting feedback (${counts.submitted})` },
          { key: "evaluated", label: `Evaluated (${counts.evaluated})` },
        ].map((tab) => (
          <Link
            key={tab.key}
            href={query({ status: tab.key })}
            className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              (params.status ?? "all") === tab.key
                ? "bg-ink text-white"
                : "border border-ink/15 text-ink/70 hover:border-ink/30"
            }`}
          >
            {tab.label}
          </Link>
        ))}
        <span className="mx-2 h-6 w-px bg-ink/10" />
        <Link
          href={query({ category: "all" })}
          className={`rounded-lg px-3 py-2 text-sm font-semibold ${
            !params.category || params.category === "all" ? "bg-crimson/10 text-crimson" : "text-ink/60 hover:text-ink"
          }`}
        >
          All modules
        </Link>
        {CATEGORIES.map((category) => (
          <Link
            key={category}
            href={query({ category })}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${
              params.category === category ? "bg-crimson/10 text-crimson" : "text-ink/60 hover:text-ink"
            }`}
          >
            {CATEGORY_LABEL[category]}
          </Link>
        ))}
      </div>

      {filtered.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((assignment) => (
            <article key={assignment.id} className="flex flex-col rounded-2xl border border-ink/10 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-crimson uppercase">
                    {CATEGORY_LABEL[assignment.category as Category]}
                  </p>
                  <h2 className="mt-1 text-lg font-bold leading-snug text-ink">{assignment.title}</h2>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {assignment.submission ? (
                    <StatusPill status={assignment.submission.status} />
                  ) : (
                    <Pill tone="grey">Not started</Pill>
                  )}
                  {assignment.access_tier === "premium" && <Pill tone="gold">Included</Pill>}
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink/60">{assignment.instructions}</p>
              <div className="mt-auto flex items-center justify-between pt-5 text-xs text-ink/50">
                <span>Due {formatDate(assignment.due_at)}</span>
                <ActionLink href={`/mentorship/assignments/${assignment.id}`} variant="quiet" className="h-8 px-2">
                  {assignment.submission ? "View submission" : "Open assignment"} →
                </ActionLink>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty title="Nothing here yet">
          {params.status === "evaluated"
            ? "Your mentor has not evaluated an assignment in this filter yet."
            : "New assignments from your programme will appear here."}
        </Empty>
      )}
    </div>
  );
}
