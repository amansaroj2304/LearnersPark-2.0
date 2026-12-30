import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Container } from "@/components/ui/container";
import { Field, inputClass, submitClass } from "@/components/mentorship/ui";
import { ExaminationStatusBadge } from "@/components/exams/status-badge";
import {
  batchDashboardPath,
  batchPath,
  canRegister,
  CURRENT_STATUSES,
  formatBatchDate,
  minDob,
  registrationLabel,
} from "@/lib/exams/batches";
import { getBatch, getMyEnrolmentForExam, getMyStudent } from "@/lib/exams/batch-queries";
import { getExaminationBySlug } from "@/lib/exams/queries";
import { registerForBatch } from "../actions";

export const instant = false;

export const metadata: Metadata = {
  title: "Batch registration | Written Examination | LearnSSB",
  robots: { index: false, follow: false },
};

type Params = { params: Promise<{ slug: string; batch: string }>; searchParams: Promise<{ error?: string }> };

export default async function BatchRegistrationPage({ params, searchParams }: Params) {
  const { slug, batch: batchSlug } = await params;
  const { error } = await searchParams;

  const [exam, batch, student] = await Promise.all([
    getExaminationBySlug(slug),
    getBatch(slug, batchSlug),
    getMyStudent(),
  ]);
  if (!exam || !batch) notFound();

  const path = batchPath(slug, batchSlug);
  // Same registration flow as mentorship: sign in (or create an account) first.
  if (!student) redirect(`/login?next=${encodeURIComponent(path)}`);

  const { enrolment } = await getMyEnrolmentForExam(slug);
  if (enrolment) redirect(`${batchDashboardPath(slug)}?welcome=1`);

  const open = canRegister(batch);
  const includes = [
    `A seat in the ${exam.abbreviation} ${batch.name} batch`,
    "A personal batch dashboard on your Learners Park account",
    `Early access to ${exam.abbreviation} study material, practice and mock tests as they are published`,
  ];

  return (
    <div className="min-h-screen bg-bg-light">
      <SiteHeader />
      <Container className="max-w-[980px] py-10 sm:py-14">
        <Link
          href={`/written-examination/${slug}#batches`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink/60 hover:text-crimson"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {exam.abbreviation} batches
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-crimson uppercase">
              {exam.abbreviation} · Batch registration · Step 1 of 1
            </p>
            <h1 className="mt-2 text-[clamp(2rem,4.4vw,3rem)] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink">
              Join {exam.abbreviation} batch <span className="text-crimson">{batch.name}</span>
            </h1>
            <span className="mt-3 block h-[3px] w-14 bg-gold" />
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink/60">
              {exam.full_name}. Confirm your details and we will add {batch.name} to your permanent Learners Park
              student account ({student.student_id}). The same account already holds your SSB practice, mentorship and
              progress.
            </p>

            {error && (
              <p role="alert" className="mt-6 rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">
                {error}
              </p>
            )}

            {open ? (
              <form action={registerForBatch} className="mt-8 rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
                <input type="hidden" name="examSlug" value={slug} />
                <input type="hidden" name="batchSlug" value={batch.slug} />
                <input type="hidden" name="batchId" value={batch.id} />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Full name" className="sm:col-span-2">
                    <input
                      name="fullName"
                      required
                      minLength={3}
                      maxLength={80}
                      defaultValue={student.full_name}
                      className={inputClass}
                      placeholder="As on your school records"
                    />
                  </Field>
                  <Field label="Mobile number" hint="Used by the batch team only.">
                    <input
                      name="mobile"
                      required
                      inputMode="numeric"
                      maxLength={10}
                      defaultValue={student.mobile ?? ""}
                      className={inputClass}
                      placeholder="10-digit number"
                    />
                  </Field>
                  <Field label="Date of birth (optional)">
                    <input name="dateOfBirth" type="date" max={minDob()} className={inputClass} />
                  </Field>
                  <Field label="Current class / status">
                    <select name="currentStatus" defaultValue="Class 12" className={inputClass}>
                      {CURRENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Email (from your account)">
                    <input readOnly value={student.email} className={`${inputClass} bg-ink/5 text-ink/60`} />
                  </Field>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-6">
                  <p className="max-w-sm text-xs leading-relaxed text-ink/50">
                    Registration is free and non-binding. Final eligibility is decided only by the official recruitment
                    notification.
                  </p>
                  <button type="submit" className={submitClass}>
                    Register for {batch.name} and open my dashboard
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-8 rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
                <p className="text-lg font-bold text-ink">{registrationLabel(batch)}</p>
                <p className="mt-2 text-sm text-ink/60">
                  New batches and seats open here. You can still prepare for the SSB interview while you wait.
                </p>
                <Link href="/ssb" className="mt-5 inline-flex text-sm font-bold text-crimson hover:underline">
                  Go to SSB preparation →
                </Link>
              </div>
            )}
          </div>

          <aside className="h-fit rounded-3xl border border-ink/10 bg-ink p-6 text-white sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">Your batch</p>
              <ExaminationStatusBadge status={exam.status} size="sm" />
            </div>
            <p className="mt-3 text-3xl font-extrabold tracking-[-0.03em]">{batch.name}</p>
            <p className="mt-1 text-sm text-white/60">
              {exam.abbreviation} · {formatBatchDate(batch.starts_on) ?? "Start date to be announced"}
            </p>
            <ul className="mt-6 space-y-3">
              {includes.map((item) => (
                <li key={item} className="flex gap-2.5 text-sm text-white/85">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" strokeWidth={2.6} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/50">
              The examination itself is still coming soon. Your dashboard shows exactly what is available — nothing more.
            </p>
          </aside>
        </div>
      </Container>
      <SiteFooter />
    </div>
  );
}
