import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, Eye, Pencil } from "lucide-react";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { ImageUpload } from "@/components/admin/image-upload";
import { canWrite, getAdminState } from "@/lib/admin/auth";
import { getAllExaminations } from "@/lib/exams/queries";
import { RESOURCE_MODULES, STATUS_LABEL, isExamStatus, type Examination } from "@/lib/exams/types";
import { moveExamination, saveExamination, setExaminationStatus } from "./actions";

export const instant = false;

export const metadata = { title: "Written Examination Management | Admin", robots: { index: false, follow: false } };

const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-sm text-ink";
const area = "w-full rounded-lg border border-ink/15 bg-white px-2.5 py-1.5 text-sm text-ink";

function Field({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`space-y-1 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="block text-[11px] font-bold tracking-[0.08em] text-ink/50 uppercase">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-ink/45">{hint}</span>}
    </label>
  );
}

function ExamForm({ exam }: { exam: Examination }) {
  return (
    <div className="grid gap-4 rounded-2xl border border-ink/10 bg-[#f7f8f1] p-4 md:grid-cols-[200px_1fr]">
      <ImageUpload kind="exams" initialPath={exam.banner_path} label="Banner image (optional)" aspect="aspect-[16/9]" />
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <input type="hidden" name="id" value={exam.id} />
        <Field label="Abbreviation">
          <input name="abbreviation" required maxLength={12} defaultValue={exam.abbreviation} className={input} />
        </Field>
        <Field label="Full examination name">
          <input name="fullName" required maxLength={120} defaultValue={exam.full_name} className={input} />
        </Field>
        <Field label="Short introduction (card)" wide>
          <textarea name="intro" required rows={2} maxLength={400} defaultValue={exam.intro} className={area} />
        </Field>
        <Field label="Description (page and search previews)" wide>
          <textarea name="description" rows={2} maxLength={1500} defaultValue={exam.description ?? ""} className={area} />
        </Field>
        <Field label="Focus areas" hint="One per line or comma separated." wide>
          <textarea name="focusAreas" rows={3} maxLength={800} defaultValue={exam.focus_areas.join("\n")} className={area} />
        </Field>
        <Field label="Applicable services / academies / branches" hint="One per line or comma separated.">
          <textarea name="services" rows={3} maxLength={400} defaultValue={exam.services.join("\n")} className={area} />
        </Field>
        <Field label="Services label">
          <input
            name="servicesLabel"
            maxLength={40}
            defaultValue={exam.services_label}
            className={input}
            placeholder="Applicable services"
          />
        </Field>
        <Field label="Launch date (optional)" hint="Only shown to students when set. Leave blank to avoid promising a date.">
          <input type="date" name="launchDate" defaultValue={exam.launch_date ?? ""} className={input} />
        </Field>
        <Field label="Content verified on (optional)" hint="Date the syllabus, eligibility and pattern were last checked against official sources.">
          <input type="date" name="verifiedOn" defaultValue={exam.verified_on ?? ""} className={input} />
        </Field>
        <Field label="Source references (official notifications)" hint="Shown only in this admin console. Example: UPSC CGE notification, 20 December 2025." wide>
          <textarea name="sourceReferences" rows={2} maxLength={1500} defaultValue={exam.source_references ?? ""} className={area} />
        </Field>

        <fieldset className="sm:col-span-2">
          <legend className="text-[11px] font-bold tracking-[0.08em] text-ink/50 uppercase">Examination modules</legend>
          <p className="mt-1 text-[11px] text-ink/45">
            Tick the modules this examination will support. Modules stay unopenable until the examination is Active and each
            module has published content.
          </p>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {RESOURCE_MODULES.map((module) => (
              <label key={module.id} className="flex items-center gap-2 text-xs text-ink">
                <input
                  type="checkbox"
                  name="enabledModules"
                  value={module.id}
                  defaultChecked={exam.enabled_modules.includes(module.id)}
                  className="h-3.5 w-3.5 accent-[#6b0812]"
                />
                {module.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex justify-end sm:col-span-2">
          <button className="h-10 rounded-lg bg-crimson px-5 text-sm font-bold text-white hover:bg-crimson-shape disabled:opacity-60">
            Save changes
          </button>
        </div>
      </fieldset>
    </div>
  );
}

export default async function AdminExamsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const exams = await getAllExaminations();

  return (
    <>
      <PageHeader
        title="Written Examination Management"
        description="NDA, CDSE, AFCAT and CGCAT. Status, order, descriptions, banners and modules are managed here; the public section reads this configuration directly."
        actions={
          <Link
            href="/written-examination"
            target="_blank"
            className="h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold leading-[2.4rem] text-ink hover:bg-ink/5"
          >
            View public page
          </Link>
        }
      />

      <div className="space-y-6 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">{saved}</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        {exams.length === 0 ? (
          <div className="space-y-3">
            <p className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-[#6b520f]">
              The examinations table is not available yet. Run{" "}
              <code className="rounded bg-white/60 px-1">0012_written_examination.sql</code> in the Supabase SQL Editor. Until then the
              public section shows the built-in configuration (all four Coming Soon).
            </p>
            <EmptyState title="No examinations loaded" description="Apply the 0012 migration to manage examinations here." />
          </div>
        ) : (
          <div className="space-y-3">
            {exams.map((exam, index) => (
              <article key={exam.id} className="rounded-2xl border border-ink/10 bg-white p-4">
                <div className="flex flex-wrap items-start gap-4">
                  <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-ink text-sm font-extrabold text-gold">
                    {exam.abbreviation}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-ink">{exam.full_name}</h2>
                      <Badge tone={exam.status === "active" ? "green" : exam.status === "disabled" ? "grey" : "amber"}>
                        {STATUS_LABEL[isExamStatus(exam.status) ? exam.status : "coming_soon"]}
                      </Badge>
                      <span className="text-[11px] text-ink/45">/written-examination/{exam.slug}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink/55">
                      {exam.focus_areas.join(" · ") || "No focus areas"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink/45">
                      {exam.launch_date ? `Launch: ${exam.launch_date}` : "No launch date"} ·{" "}
                      {exam.verified_on ? `Verified: ${exam.verified_on}` : "Not verified"} ·{" "}
                      {exam.enabled_modules.length} modules
                    </p>
                  </div>
                  {writable && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <form action={moveExamination}>
                        <input type="hidden" name="id" value={exam.id} />
                        <input type="hidden" name="direction" value="up" />
                        <button
                          disabled={index === 0}
                          aria-label={`Move ${exam.abbreviation} up`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form action={moveExamination}>
                        <input type="hidden" name="id" value={exam.id} />
                        <input type="hidden" name="direction" value="down" />
                        <button
                          disabled={index === exams.length - 1}
                          aria-label={`Move ${exam.abbreviation} down`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form action={setExaminationStatus} className="flex items-center gap-1.5">
                        <input type="hidden" name="id" value={exam.id} />
                        <label className="sr-only" htmlFor={`status-${exam.id}`}>
                          Status for {exam.abbreviation}
                        </label>
                        <select
                          id={`status-${exam.id}`}
                          name="status"
                          defaultValue={exam.status}
                          className="h-8 rounded-lg border border-ink/15 bg-white px-2 text-xs font-semibold text-ink"
                        >
                          <option value="coming_soon">Coming Soon</option>
                          <option value="active">Active</option>
                          <option value="disabled">Disabled</option>
                        </select>
                        <button className="flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 px-2.5 text-xs font-bold text-ink hover:bg-ink/5">
                          <Eye className="h-3.5 w-3.5" /> Apply
                        </button>
                      </form>
                      <Link
                        href={`/admin/exams/preview/${exam.slug}`}
                        target="_blank"
                        aria-label={`Preview ${exam.abbreviation} as a student`}
                        className="flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 px-2.5 text-xs font-bold text-ink hover:bg-ink/5"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Preview
                      </Link>
                    </div>
                  )}
                </div>

                {writable && (
                  <details className="mt-3 border-t border-ink/8 pt-3">
                    <summary className="flex w-fit cursor-pointer items-center gap-1.5 text-xs font-bold text-crimson [&::-webkit-details-marker]:hidden">
                      <Pencil className="h-3.5 w-3.5" /> Edit details
                    </summary>
                    <form action={saveExamination} className="mt-3">
                      <ExamForm exam={exam} />
                    </form>
                  </details>
                )}
              </article>
            ))}
          </div>
        )}

        <section className="rounded-2xl border border-ink/10 bg-[#fafaf4] p-4 text-xs leading-relaxed text-ink/55">
          <p className="font-bold text-ink/70">How status works</p>
          <p className="mt-1">
            <strong>Coming Soon</strong> — listed everywhere with a Coming Soon badge; the detail page shows the Coming Soon page;
            resources stay locked. <strong>Active</strong> — listed and openable; modules marked &ldquo;Opening soon&rdquo; until content
            exists. <strong>Disabled</strong> — hidden from the public site (404). Only administrators can change this; every change is
            written to the audit log.
          </p>
        </section>
      </div>
    </>
  );
}
