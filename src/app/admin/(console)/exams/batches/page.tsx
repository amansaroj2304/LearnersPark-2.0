import Link from "next/link";
import { ArrowLeft, ExternalLink, Plus } from "lucide-react";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { canWrite, getAdminState } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { BATCH_COLUMNS, ENROLMENT_COLUMNS, batchDashboardPath, batchPath, seatsLeft, type Enrolment, type ExamBatch } from "@/lib/exams/batches";
import { EXAM_SLUGS } from "@/lib/exams/slugs";
import { formatDate } from "@/lib/mentorship/constants";
import { cancelEnrolment, saveBatch } from "./actions";

export const instant = false;
export const metadata = { title: "Exam batches | Admin", robots: { index: false, follow: false } };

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

type StudentRow = Enrolment & { students: { student_id: string; email: string } | null };

export default async function AdminBatchesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();

  let available = Boolean(service);
  let batches: ExamBatch[] = [];
  let students: StudentRow[] = [];
  if (service) {
    const [b, s] = await Promise.all([
      service.from("exam_batches").select(BATCH_COLUMNS).order("examination_slug").order("sort_order").limit(200),
      service
        .from("exam_batch_enrolments")
        .select(`${ENROLMENT_COLUMNS},students(student_id,email)`)
        .order("enrolled_at", { ascending: false })
        .limit(500),
    ]);
    if (b.error?.code === "42P01" || b.error?.code === "PGRST205") available = false;
    batches = (b.data ?? []) as ExamBatch[];
    students = (s.data ?? []) as unknown as StudentRow[];
  }
  const counts = students.reduce<Record<string, number>>((acc, e) => {
    if (e.status === "registered") acc[e.batch_id] = (acc[e.batch_id] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <>
      <PageHeader
        title="Exam batches"
        description="NDA and other written-examination batches. Registrations reuse the student's existing Learners Park account."
        actions={
          <Link href="/admin/exams" className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-ink/5">
            <ArrowLeft className="h-4 w-4" /> Written exams
          </Link>
        }
      />
      <div className="space-y-6 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">{saved}</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}
        {!available && (
          <p className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-[#6b520f]">
            Batches are not available yet. Run <code className="rounded bg-white/60 px-1">0013_written_exam_batches.sql</code> in the
            Supabase SQL Editor. Until then the NDA page shows the built-in &ldquo;Sierra 20&rdquo; batch.
          </p>
        )}

        {available && batches.length === 0 && (
          <EmptyState title="No batches" description="Create the first batch with the form below." />
        )}

        {batches.map((batch) => {
          const rows = students.filter((s) => s.batch_id === batch.id);
          const registered = counts[batch.id] ?? 0;
          const left = seatsLeft({ capacity: batch.capacity, registered });
          return (
            <article key={batch.id} className="rounded-2xl border border-ink/10 bg-white p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex h-12 min-w-14 items-center justify-center rounded-xl bg-ink px-2 text-xs font-extrabold text-gold uppercase">
                  {batch.examination_slug}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-ink">{batch.name}</h2>
                    <Badge tone={batch.registration_status === "open" ? "green" : "grey"}>
                      {batch.registration_status === "open" ? "Registration open" : "Closed"}
                    </Badge>
                    <span className="text-[11px] text-ink/45">{batchPath(batch.examination_slug, batch.slug)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink/55">
                    {registered} registered{left !== null ? ` · ${left} seats left of ${batch.capacity}` : " · unlimited seats"} ·{" "}
                    {batch.starts_on ? `Starts ${batch.starts_on}` : "No start date"}
                  </p>
                </div>
                <Link
                  href={`/written-examination/${batch.examination_slug}#batches`}
                  target="_blank"
                  className="flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 px-2.5 text-xs font-bold text-ink hover:bg-ink/5"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Public page
                </Link>
              </div>

              {writable && (
                <details className="mt-3 border-t border-ink/8 pt-3">
                  <summary className="w-fit cursor-pointer text-xs font-bold text-crimson">Edit batch</summary>
                  <form action={saveBatch} className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="id" value={batch.id} />
                    <input type="hidden" name="examSlug" value={batch.examination_slug} />
                    <Field label="Name">
                      <input name="name" required maxLength={60} defaultValue={batch.name} className={input} />
                    </Field>
                    <Field label="Registration">
                      <select name="registrationStatus" defaultValue={batch.registration_status} className={input}>
                        <option value="open">Open</option>
                        <option value="closed">Closed</option>
                      </select>
                    </Field>
                    <Field label="Start date (optional)" hint="Shown only when set.">
                      <input type="date" name="startsOn" defaultValue={batch.starts_on ?? ""} className={input} />
                    </Field>
                    <Field label="Capacity (optional)" hint="Blank = unlimited. Full batches refuse new registrations in the database.">
                      <input type="number" name="capacity" min={1} max={500} defaultValue={batch.capacity ?? ""} className={input} />
                    </Field>
                    <Field label="Description" wide>
                      <textarea name="description" rows={2} maxLength={600} defaultValue={batch.description ?? ""} className={area} />
                    </Field>
                    <button className="h-9 w-fit rounded-lg bg-crimson px-4 text-xs font-bold text-white hover:bg-crimson-shape">Save batch</button>
                  </form>
                </details>
              )}

              <div className="mt-3 border-t border-ink/8 pt-3">
                <p className="text-xs font-bold text-ink/70">Registrations ({rows.length})</p>
                {rows.length === 0 ? (
                  <p className="mt-2 text-xs text-ink/45">No registrations yet.</p>
                ) : (
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[11px] tracking-[0.06em] text-ink/45 uppercase">
                        <tr>
                          <th className="py-1.5 pr-3">Student</th>
                          <th className="py-1.5 pr-3">Contact</th>
                          <th className="py-1.5 pr-3">Status</th>
                          <th className="py-1.5 pr-3">Registered</th>
                          {writable && <th className="py-1.5" />}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row.id} className="border-t border-ink/5">
                            <td className="py-2 pr-3">
                              <span className="font-semibold text-ink">{row.full_name}</span>
                              <span className="ml-2 font-mono text-ink/45">{row.students?.student_id ?? row.student_id}</span>
                            </td>
                            <td className="py-2 pr-3 text-ink/60">
                              {row.mobile ?? "—"} · {row.students?.email ?? "—"}
                            </td>
                            <td className="py-2 pr-3">
                              <Badge tone={row.status === "registered" ? "green" : "grey"}>{row.status}</Badge>
                            </td>
                            <td className="py-2 pr-3 text-ink/60">{formatDate(row.enrolled_at)}</td>
                            {writable && (
                              <td className="py-2 text-right">
                                <form action={cancelEnrolment}>
                                  <input type="hidden" name="id" value={row.id} />
                                  <button className="text-[11px] font-bold text-crimson hover:underline">
                                    {row.status === "cancelled" ? "Restore" : "Cancel"}
                                  </button>
                                </form>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="mt-2 text-[11px] text-ink/40">
                  A student&apos;s batch dashboard: <code>{batchDashboardPath(batch.examination_slug)}</code>
                </p>
              </div>
            </article>
          );
        })}

        {writable && available && (
          <details className="rounded-2xl border border-ink/10 bg-[#fafaf4] p-4" open={batches.length === 0}>
            <summary className="flex w-fit cursor-pointer items-center gap-1.5 text-sm font-bold text-crimson">
              <Plus className="h-4 w-4" /> New batch
            </summary>
            <form action={saveBatch} className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Examination">
                <select name="examSlug" className={input} defaultValue="nda">
                  {EXAM_SLUGS.map((s) => (
                    <option key={s} value={s}>
                      {s.toUpperCase()}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Name" hint="e.g. Sierra 21">
                <input name="name" required maxLength={60} className={input} />
              </Field>
              <Field label="URL slug" hint="Lowercase, e.g. sierra-21">
                <input name="slug" maxLength={40} pattern="[a-z0-9-]+" className={input} />
              </Field>
              <Field label="Capacity (optional)">
                <input type="number" name="capacity" min={1} max={500} className={input} />
              </Field>
              <Field label="Start date (optional)">
                <input type="date" name="startsOn" className={input} />
              </Field>
              <Field label="Registration">
                <select name="registrationStatus" className={input} defaultValue="open">
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </select>
              </Field>
              <Field label="Description" wide>
                <textarea name="description" rows={2} maxLength={600} className={area} />
              </Field>
              <button className="h-9 w-fit rounded-lg bg-crimson px-4 text-xs font-bold text-white hover:bg-crimson-shape">Create batch</button>
            </form>
          </details>
        )}
      </div>
    </>
  );
}
