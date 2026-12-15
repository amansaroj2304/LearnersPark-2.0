"use client";

import { useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { evaluateSubmission } from "@/lib/mentorship/actions/mentor";
import { ASSESSMENTS, ASSESSMENT_LABEL, SCORE_LABELS, type AssessmentKey } from "@/lib/mentorship/constants";
import { Field, InternalMetricNote, inputClass, submitClass, textareaClass } from "@/components/mentorship/ui";

type Criterion = { id: string; key: string; label: string; category: string; description: string | null };

type Existing = {
  overall_rating: number | null;
  summary: string;
  strengths: string | null;
  improvements: string | null;
  next_activities: string | null;
  follow_up_date: string | null;
  resubmission_allowed?: boolean;
  scores: Record<string, { score: number; remarks: string | null }>;
};

function PublishButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${submitClass} disabled:opacity-60`}>
      {pending ? "Saving…" : label}
    </button>
  );
}

export function EvaluateForm({
  submissionId,
  defaultCategory,
  criteria,
  existing,
}: {
  submissionId: string;
  defaultCategory: AssessmentKey;
  criteria: Criterion[];
  existing: Existing | null;
}) {
  const [category, setCategory] = useState<AssessmentKey>(defaultCategory);
  const [localError, setLocalError] = useState<string | null>(null);
  const visible = criteria.filter((criterion) => criterion.category === category);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const missing = visible.some((criterion) => !form.querySelector(`input[name="score-${criterion.id}"]:checked`));
    if (missing) {
      event.preventDefault();
      setLocalError("Give every visible criterion a score before publishing.");
      return;
    }
    setLocalError(null);
  }

  return (
    <form action={evaluateSubmission} onSubmit={handleSubmit} className="space-y-6">
      <input type="hidden" name="submissionId" value={submissionId} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Assessment type">
          <select name="category" value={category} onChange={(event) => setCategory(event.target.value as AssessmentKey)} className={inputClass}>
            {ASSESSMENTS.map((assessment) => (
              <option key={assessment.key} value={assessment.key}>
                {assessment.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Overall rating (1–10)">
          <input
            name="overall"
            type="number"
            min={1}
            max={10}
            defaultValue={existing?.overall_rating ?? 6}
            className={inputClass}
            required
          />
        </Field>
        <Field label="Follow-up date">
          <input name="followUp" type="date" defaultValue={existing?.follow_up_date ?? ""} className={inputClass} />
        </Field>
      </div>

      <div>
        <h3 className="text-xs font-bold tracking-[0.08em] text-ink/55 uppercase">
          {ASSESSMENT_LABEL[category]} criteria
        </h3>
        <InternalMetricNote className="mt-1" />
        <div className="mt-3 space-y-3">
          {visible.map((criterion) => {
            const previous = existing?.scores[criterion.id];
            return (
              <div key={criterion.id} className="rounded-2xl border border-ink/10 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">{criterion.label}</p>
                    {criterion.description && (
                      <p className="mt-0.5 text-xs text-ink/50">{criterion.description}</p>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <label
                        key={score}
                        className="flex cursor-pointer flex-col items-center gap-0.5 rounded-lg border border-ink/10 px-2 py-1 text-[10px] text-ink/55 has-checked:border-crimson has-checked:bg-crimson/8 has-checked:text-crimson"
                      >
                        <input
                          type="radio"
                          name={`score-${criterion.id}`}
                          value={score}
                          defaultChecked={previous?.score === score}
                          className="accent-crimson"
                        />
                        <span className="font-bold">{score}</span>
                        <span className="hidden text-[9px] sm:block">{SCORE_LABELS[score]}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <input
                  name={`remarks-${criterion.id}`}
                  defaultValue={previous?.remarks ?? ""}
                  placeholder="Specific observation for this criterion (optional)"
                  className={`${inputClass} mt-3`}
                />
              </div>
            );
          })}
          {!visible.length && <p className="text-sm text-ink/50">No criteria configured for this category.</p>}
        </div>
      </div>

      <Field label="Feedback summary">
        <textarea
          name="summary"
          rows={5}
          defaultValue={existing?.summary ?? ""}
          className={textareaClass}
          placeholder="What did the candidate do well, what pattern did you notice, and what should they practise next?"
          required
          minLength={20}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Strengths">
          <textarea name="strengths" rows={3} defaultValue={existing?.strengths ?? ""} className={textareaClass} />
        </Field>
        <Field label="Areas to improve">
          <textarea name="improvements" rows={3} defaultValue={existing?.improvements ?? ""} className={textareaClass} />
        </Field>
        <Field label="Next activities" className="sm:col-span-2">
          <textarea
            name="nextActivities"
            rows={3}
            defaultValue={existing?.next_activities ?? ""}
            className={textareaClass}
            placeholder="Concrete drills, practice prompts or readings before the next session."
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm text-ink/70">
        <input type="checkbox" name="resubmission" defaultChecked={existing?.resubmission_allowed ?? false} className="accent-crimson" />
        Allow the candidate to submit a revised version
      </label>

      {localError && (
        <p role="alert" className="rounded-lg bg-crimson/8 px-3 py-2 text-sm font-semibold text-crimson">
          {localError}
        </p>
      )}
      <div className="flex justify-end">
        <PublishButton label={existing ? "Update evaluation" : "Publish evaluation"} />
      </div>
    </form>
  );
}
