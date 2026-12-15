import { Badge, DataTable, PageHeader } from "@/components/admin/ui";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { requestCorrection } from "@/lib/mentorship/actions/admin";
import { toArray } from "@/lib/mentorship/queries";
import { formatDateTime } from "@/lib/mentorship/constants";

export const instant = false;

type Submission = {
  id: string;
  version: number;
  status: string;
  submitted_at: string;
  student: { full_name: string; student_id: string } | null;
  assignment: { title: string; category: string } | null;
  evaluations: {
    id: string;
    overall_rating: number | null;
    summary: string;
    created_at: string;
    mentor: { full_name: string } | null;
    evaluation_scores: { score: number; criterion: { label: string } | null }[];
  }[];
};

export default async function AdminEvaluationsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string; filter?: string }>;
}) {
  const { saved, error, filter } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();
  if (!service) return <p className="p-8 text-sm text-crimson">Database is not configured.</p>;

  let query = service
    .from("submissions")
    .select(
      "id,version,status,submitted_at,student:students(full_name,student_id),assignment:assignments(title,category),evaluations(id,overall_rating,summary,created_at,mentor:mentor_profiles(full_name),evaluation_scores(score,criterion:evaluation_criteria(label)))",
    )
    .eq("is_latest", true)
    .order("submitted_at", { ascending: false })
    .limit(100);
  if (filter === "evaluated") query = query.eq("status", "evaluated");
  if (filter === "pending") query = query.eq("status", "submitted");

  const { data } = await query;
  const rows = (data ?? []) as unknown as Submission[];

  return (
    <>
      <PageHeader
        title="Evaluations"
        description="Review published mentor feedback. Requesting a correction notifies the mentor and is audited."
        actions={
          <div className="flex gap-1 text-xs font-semibold">
            {[
              { value: "", label: "All" },
              { value: "pending", label: "Awaiting feedback" },
              { value: "evaluated", label: "Evaluated" },
            ].map((tab) => (
              <a
                key={tab.value}
                href={tab.value ? `/admin/mentorship/evaluations?filter=${tab.value}` : "/admin/mentorship/evaluations"}
                className={`rounded-lg px-3 py-1.5 ${(filter ?? "") === tab.value ? "bg-ink text-white" : "bg-white text-ink/60"}`}
              >
                {tab.label}
              </a>
            ))}
          </div>
        }
      />
      <div className="space-y-4 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">Saved. The mentor has been notified.</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        {rows.length ? (
          <DataTable head={["Candidate", "Assignment", "Mentor feedback", "Status", writable ? "Action" : ""]}>
            {rows.map((submission) => {
              const evaluation = toArray(submission.evaluations)[0];
              return (
                <tr key={submission.id} className="border-b border-ink/6 align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{submission.student?.full_name}</p>
                    <p className="font-mono text-[11px] text-ink/45">{submission.student?.student_id}</p>
                    <p className="text-[11px] text-ink/40">v{submission.version} · {formatDateTime(submission.submitted_at)}</p>
                  </td>
                  <td className="px-4 py-3 text-ink/70">
                    {submission.assignment?.title}
                    <span className="block text-[11px] text-ink/45">{submission.assignment?.category.toUpperCase()}</span>
                  </td>
                  <td className="max-w-sm px-4 py-3">
                    {evaluation ? (
                      <>
                        <p className="text-xs font-semibold text-ink">
                          {evaluation.mentor?.full_name} · overall {evaluation.overall_rating}/10
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-ink/55">{evaluation.summary}</p>
                        <p className="mt-1 text-[11px] text-ink/40">
                          {(evaluation.evaluation_scores ?? []).length} criteria scored
                        </p>
                      </>
                    ) : (
                      <span className="text-xs text-ink/40">No feedback yet</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={submission.status === "evaluated" ? "green" : submission.status === "returned" ? "amber" : "grey"}>
                      {submission.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {writable && evaluation && (
                      <details>
                        <summary className="cursor-pointer text-xs font-bold text-crimson">Request correction</summary>
                        <form action={requestCorrection} className="mt-2 w-60 space-y-1.5 rounded-xl border border-ink/10 bg-[#f7f8f1] p-3">
                          <input type="hidden" name="submissionId" value={submission.id} />
                          <textarea name="message" rows={3} className="w-full rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-xs" placeholder="What should the mentor revisit?" minLength={10} />
                          <button className="h-8 w-full rounded-lg bg-crimson text-xs font-bold text-white">Notify mentor</button>
                        </form>
                      </details>
                    )}
                  </td>
                </tr>
              );
            })}
          </DataTable>
        ) : (
          <p className="rounded-2xl border border-dashed border-ink/15 bg-white px-5 py-10 text-center text-sm text-ink/50">
            No submissions match this filter.
          </p>
        )}
      </div>
    </>
  );
}
