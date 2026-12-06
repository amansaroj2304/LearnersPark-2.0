import Link from "next/link";
import { notFound } from "next/navigation";
import { mentorHasStudent, requireMentor } from "@/lib/mentorship/access";
import { createClient } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/supabase/service";
import { EvaluateForm } from "@/components/mentorship/evaluate-form";
import { toArray } from "@/lib/mentorship/queries";
import { PageTitle, Panel, Pill, StatusPill, InternalMetricNote } from "@/components/mentorship/ui";
import { DEFAULT_ASSESSMENT, formatDateTime, type AssessmentKey, type Category } from "@/lib/mentorship/constants";

export const instant = false;

export default async function EvaluatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { id } = await params;
  const { error, saved } = await searchParams;
  const mentor = await requireMentor();
  const supabase = await createClient();

  const { data: submission } = await supabase
    .from("submissions")
    .select(
      `id,version,status,content,link_url,submitted_at,resubmission_allowed,student:students(id,full_name,student_id),
       assignment:assignments(id,title,category,instructions),
       submission_files(id,file_name,storage_path,mime_type,size_bytes),
       evaluations(id,overall_rating,summary,strengths,improvements,next_activities,follow_up_date,
         evaluation_scores(criterion_id,score,remarks))`,
    )
    .eq("id", id)
    .maybeSingle();

  if (!submission) notFound();
  const studentRef = Array.isArray(submission.student) ? submission.student[0] : submission.student;
  if (!studentRef || !(await mentorHasStudent(mentor.profile.id, studentRef.id))) notFound();

  const { data: criteria } = await supabase
    .from("evaluation_criteria")
    .select("id,key,label,category,description")
    .order("position");

  const files = toArray(submission.submission_files) as { id: string; file_name: string; storage_path: string; size_bytes: number | null }[];
  const service = getServiceClient();
  const signed = new Map<string, string>();
  if (service) {
    for (const file of files) {
      const { data } = await service.storage.from("mentorship").createSignedUrl(file.storage_path, 60 * 30);
      if (data?.signedUrl) signed.set(file.storage_path, data.signedUrl);
    }
  }

  const evaluation = toArray(submission.evaluations)[0] as
    | {
        id: string;
        overall_rating: number | null;
        summary: string;
        strengths: string | null;
        improvements: string | null;
        next_activities: string | null;
        follow_up_date: string | null;
        evaluation_scores: { criterion_id: string; score: number; remarks: string | null }[];
      }
    | undefined;

  const student = submission.student as unknown as { id: string; full_name: string; student_id: string } | null;
  const assignment = submission.assignment as unknown as { id: string; title: string; category: string; instructions: string } | null;
  const defaultCategory: AssessmentKey = DEFAULT_ASSESSMENT[(assignment?.category as Category) ?? "foundation"] ?? "pi";

  return (
    <div className="space-y-6">
      <Link href="/mentor/evaluations" className="text-xs font-semibold text-ink/55 hover:text-crimson">
        ← Evaluation queue
      </Link>
      <PageTitle
        eyebrow={student?.student_id ?? "Submission"}
        title={assignment?.title ?? "Submission"}
        description={`${student?.full_name} · version ${submission.version} · submitted ${formatDateTime(submission.submitted_at)}`}
        action={<StatusPill status={submission.status} />}
      />

      {saved && (
        <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">
          Evaluation published. The candidate has been notified.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <div className="space-y-4">
          <Panel title="Submission">
            <p className="text-xs font-bold tracking-[0.08em] text-ink/45 uppercase">Instructions</p>
            <p className="mt-1 text-sm whitespace-pre-line text-ink/70">{assignment?.instructions}</p>
            <div className="mt-4 rounded-2xl bg-[#f3f4eb] p-4">
              <p className="text-xs font-bold tracking-[0.08em] text-ink/45 uppercase">Candidate response</p>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink/80">
                {submission.content || "No written response."}
              </p>
              {submission.link_url && (
                <a href={submission.link_url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-crimson underline">
                  Open submitted link
                </a>
              )}
            </div>
            {files.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {files.map((file) => (
                  <li key={file.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-ink/70">{file.file_name}</span>
                    {signed.get(file.storage_path) ? (
                      <a href={signed.get(file.storage_path)} target="_blank" rel="noreferrer" className="font-bold text-crimson">
                        Download
                      </a>
                    ) : (
                      <span className="text-ink/40">Unavailable</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <div className="flex flex-wrap gap-2">
            <Pill tone="amber">Developmental feedback</Pill>
            <Pill tone="grey">Confidential</Pill>
          </div>
          <InternalMetricNote />
        </div>

        <Panel title={evaluation ? "Update evaluation" : "New evaluation"}>
          <EvaluateForm
            submissionId={submission.id}
            defaultCategory={defaultCategory}
            criteria={(criteria ?? []) as { id: string; key: string; label: string; category: string; description: string | null }[]}
            existing={
              evaluation
                ? {
                    overall_rating: evaluation.overall_rating,
                    summary: evaluation.summary,
                    strengths: evaluation.strengths,
                    improvements: evaluation.improvements,
                    next_activities: evaluation.next_activities,
                    follow_up_date: evaluation.follow_up_date,
                    resubmission_allowed: submission.resubmission_allowed,
                    scores: Object.fromEntries(
                      (evaluation.evaluation_scores ?? []).map((row) => [row.criterion_id, { score: row.score, remarks: row.remarks }]),
                    ),
                  }
                : null
            }
          />
        </Panel>
      </div>
    </div>
  );
}
