import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import { requireStudent } from "@/lib/mentorship/access";
import { getAssignmentDetail } from "@/lib/mentorship/queries";
import { submitAssignment } from "@/lib/mentorship/actions/student";
import { SubmissionForm } from "@/components/mentorship/submission-form";
import { InternalMetricNote, PageTitle, Pill, StatusPill } from "@/components/mentorship/ui";
import { CATEGORY_LABEL, formatDate, formatDateTime, type Category } from "@/lib/mentorship/constants";
import { getServiceClient } from "@/lib/supabase/service";

export const instant = false;
export const metadata: Metadata = { title: "Assignment | Learners Park", robots: { index: false } };

export default async function AssignmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const context = await requireStudent();
  const { id } = await params;
  const { submitted, error } = await searchParams;
  const detail = await getAssignmentDetail(id, context.student.id);
  if (!detail) notFound();

  const { assignment, submissions } = detail;
  const latest = submissions[0] ?? null;
  const evaluation = latest?.evaluations?.[0] ?? null;
  const canSubmit = !latest || latest.resubmission_allowed;

  const service = getServiceClient();
  const signedUrls = new Map<string, string>();
  if (service) {
    for (const submission of submissions) {
      for (const file of submission.submission_files ?? []) {
        const { data } = await service.storage.from("mentorship").createSignedUrl(file.storage_path, 60 * 30);
        if (data?.signedUrl) signedUrls.set(file.storage_path, data.signedUrl);
      }
    }
  }

  return (
    <div className="space-y-8">
      <Link href="/mentorship/assignments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink/60 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> All assignments
      </Link>

      <PageTitle
        eyebrow={CATEGORY_LABEL[assignment.category as Category]}
        title={assignment.title}
        description={`Due ${formatDate(assignment.due_at)}`}
        action={
          <div className="flex items-center gap-2">
            <Pill tone={assignment.access_tier === "premium" ? "gold" : "grey"}>{assignment.access_tier}</Pill>
            {latest && <StatusPill status={latest.status} />}
          </div>
        }
      />

      {submitted && (
        <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">
          Submission saved. Your mentor has been notified.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-ink/10 bg-white p-6">
          <h2 className="text-sm font-bold tracking-[0.1em] text-ink/50 uppercase">Instructions</h2>
          <p className="mt-3 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink/75">
            {assignment.instructions}
          </p>
          {Array.isArray(assignment.resources) && assignment.resources.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-bold text-ink">Resources</p>
              <ul className="mt-2 space-y-1.5">
                {(assignment.resources as { title: string; url: string }[]).map((resource) => (
                  <li key={resource.url}>
                    <Link href={resource.url} className="inline-flex items-center gap-1.5 text-sm font-semibold text-crimson hover:underline">
                      {resource.title} <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-ink/10 bg-[#fafaf4] p-6">
          <h2 className="text-sm font-bold tracking-[0.1em] text-ink/50 uppercase">Submission</h2>
          {latest ? (
            <div className="mt-3 space-y-2 text-sm text-ink/70">
              <p>
                Version <strong>{latest.version}</strong> · {formatDateTime(latest.submitted_at)}
              </p>
              <StatusPill status={latest.status} />
              <p className="text-xs text-ink/50">
                {(latest.evaluations ?? []).length
                  ? "Your mentor has published feedback below."
                  : "Your mentor will review this and publish feedback."}
              </p>
              {latest.resubmission_allowed && (
                <p className="rounded-lg bg-gold/15 px-3 py-2 text-xs font-semibold text-[#7d5f10]">
                  Your mentor has opened this assignment for resubmission.
                </p>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink/60">You have not submitted this assignment yet.</p>
          )}
        </section>
      </div>

      {evaluation && (
        <section className="rounded-2xl border-2 border-gold/40 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-crimson uppercase">Mentor evaluation</p>
              <h2 className="mt-1 text-lg font-bold text-ink">
                {evaluation.mentor?.full_name ?? "Your mentor"} · {formatDate(evaluation.created_at)}
              </h2>
            </div>
            <Pill tone="gold">Overall {evaluation.overall_rating ?? "—"}/10</Pill>
          </div>
          <p className="mt-4 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink/75">{evaluation.summary}</p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {evaluation.strengths && (
              <div className="rounded-xl border border-[#2f9e5b]/25 bg-[#2f9e5b]/6 p-4">
                <p className="text-xs font-bold tracking-[0.1em] text-[#256e42] uppercase">Strengths</p>
                <p className="mt-2 whitespace-pre-line text-sm text-ink/75">{evaluation.strengths}</p>
              </div>
            )}
            {evaluation.improvements && (
              <div className="rounded-xl border border-gold/40 bg-gold/8 p-4">
                <p className="text-xs font-bold tracking-[0.1em] text-[#7d5f10] uppercase">Improvement areas</p>
                <p className="mt-2 whitespace-pre-line text-sm text-ink/75">{evaluation.improvements}</p>
              </div>
            )}
          </div>

          {evaluation.evaluation_scores?.length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="border-b border-ink/10 text-left text-xs font-bold tracking-[0.08em] text-ink/45 uppercase">
                    <th className="py-2">Criterion</th>
                    <th className="py-2">Score</th>
                    <th className="py-2">Mentor remark</th>
                  </tr>
                </thead>
                <tbody>
                  {(evaluation.evaluation_scores ?? []).map((score, index) => (
                    <tr key={index} className="border-b border-ink/6 last:border-0">
                      <td className="py-2 font-semibold text-ink/80">{score.criterion?.label ?? "Criterion"}</td>
                      <td className="py-2 tabular-nums text-ink/70">{score.score}/5</td>
                      <td className="py-2 text-ink/60">{score.remarks ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {evaluation.next_activities && (
            <div className="mt-5 rounded-xl bg-ink p-4 text-white">
              <p className="text-xs font-bold tracking-[0.12em] text-gold uppercase">Next activities</p>
              <p className="mt-2 whitespace-pre-line text-sm text-white/80">{evaluation.next_activities}</p>
              {evaluation.follow_up_date && (
                <p className="mt-2 text-xs text-white/55">Follow-up: {formatDate(evaluation.follow_up_date)}</p>
              )}
            </div>
          )}
          <InternalMetricNote className="mt-4" />
        </section>
      )}

      <section className="rounded-2xl border border-ink/10 bg-white p-6">
        <h2 className="text-lg font-bold text-ink">
          {latest ? (canSubmit ? "Submit a new version" : "Your submission") : "Submit your work"}
        </h2>
        <p className="mt-1 text-sm text-ink/55">
          {canSubmit
            ? "Written response, link or files — at least one is required."
            : "Resubmission opens when your mentor asks for another attempt."}
        </p>
        <div className="mt-5">
          {canSubmit ? (
            <SubmissionForm
              action={submitAssignment}
              assignmentId={assignment.id}
              allowFiles={assignment.allow_files}
              label={latest ? `Submit version ${latest.version + 1}` : "Submit assignment"}
            />
          ) : (
            <div className="space-y-3">
              {latest?.content && (
                <div className="rounded-xl bg-[#fafaf4] p-4 text-sm whitespace-pre-line text-ink/75">{latest.content}</div>
              )}
              {latest?.link_url && (
                <a href={latest.link_url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-crimson hover:underline">
                  {latest.link_url}
                </a>
              )}
              {latest?.submission_files?.length ? (
                <ul className="space-y-2">
                  {(latest.submission_files ?? []).map((file) => (
                    <li key={file.id} className="flex items-center justify-between rounded-lg border border-ink/10 px-3 py-2 text-sm">
                      <span className="truncate text-ink/75">{file.file_name}</span>
                      {signedUrls.get(file.storage_path) ? (
                        <a
                          href={signedUrls.get(file.storage_path)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-crimson hover:underline"
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </a>
                      ) : (
                        <span className="text-xs text-ink/40">Unavailable</span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
        </div>
      </section>

      {submissions.length > 1 && (
        <section className="rounded-2xl border border-ink/10 bg-white p-6">
          <h2 className="text-lg font-bold text-ink">Submission history</h2>
          <p className="mt-1 text-sm text-ink/55">Earlier versions are kept permanently on your record.</p>
          <ol className="mt-4 space-y-3">
            {submissions.slice(1).map((submission) => (
              <li key={submission.id} className="rounded-xl border border-ink/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-ink">
                    Version {submission.version} · {formatDateTime(submission.submitted_at)}
                  </p>
                  <StatusPill status={submission.status} />
                </div>
                {submission.content && (
                  <p className="mt-2 line-clamp-3 text-sm whitespace-pre-line text-ink/60">{submission.content}</p>
                )}
                {submission.evaluations[0] && (
                  <p className="mt-2 text-xs text-ink/50">
                    Evaluated by {submission.evaluations[0].mentor?.full_name} ·{" "}
                    {formatDate(submission.evaluations[0].created_at)} · overall{" "}
                    {submission.evaluations[0].overall_rating ?? "—"}/10
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {!latest && (
        <p className="text-xs text-ink/45">
          Submissions are private to you, your assigned mentor and programme administrators.
        </p>
      )}
    </div>
  );
}
