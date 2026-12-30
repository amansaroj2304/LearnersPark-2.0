import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isMissingTable } from "@/lib/showcase/builtin";
import {
  BATCH_COLUMNS,
  ENROLMENT_COLUMNS,
  defaultBatches,
  examEntryLabel,
  examEntryPath,
  type ExamEntry,
  type BatchWithSeats,
  type Enrolment,
  type ExamBatch,
} from "./batches";

function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

function usable(error: { code?: string; message?: string } | null | undefined) {
  if (isMissingTable(error)) return false;
  if (!error) return true;
  return !(
    ["401", "403", "PGRST300", "PGRST301"].includes(String(error.code ?? "")) ||
    /invalid api key|jwt|unauthori[sz]ed/i.test(error.message ?? "")
  );
}

/** Public batches of an examination with their registered seat counts. Never throws. */
export async function getBatchesForExam(examSlug: string): Promise<BatchWithSeats[]> {
  if (!isConfigured()) return defaultBatches(examSlug);
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("exam_batches")
      .select(BATCH_COLUMNS)
      .eq("examination_slug", examSlug)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(50);
    if (!usable(error)) return defaultBatches(examSlug);
    const batches = (data ?? []) as ExamBatch[];
    if (!batches.length) return [];

    const { data: rows } = await supabase
      .from("exam_batch_enrolments")
      .select("batch_id")
      .in(
        "batch_id",
        batches.map((b) => b.id),
      )
      .eq("status", "registered")
      .limit(5000);
    const counts = new Map<string, number>();
    for (const row of (rows ?? []) as { batch_id: string }[]) counts.set(row.batch_id, (counts.get(row.batch_id) ?? 0) + 1);
    return batches.map((b) => ({ ...b, registered: counts.get(b.id) ?? 0 }));
  } catch {
    return defaultBatches(examSlug);
  }
}

export async function getBatch(examSlug: string, batchSlug: string): Promise<BatchWithSeats | null> {
  const all = await getBatchesForExam(examSlug);
  return all.find((b) => b.slug === batchSlug) ?? null;
}

/** The signed-in student's students row (created automatically at sign-up). */
export const getMyStudent = cache(async () => {
  if (!isConfigured()) return null;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return null;
  const { data } = await supabase
    .from("students")
    .select("id,user_id,student_id,full_name,email,mobile,created_at")
    .eq("user_id", claims.claims.sub)
    .maybeSingle<{
      id: string;
      user_id: string;
      student_id: string;
      full_name: string;
      email: string;
      mobile: string | null;
      created_at: string;
    }>();
  return data ?? null;
});

/** All of this student's live batch enrolments with their batch. */
export async function getMyEnrolments() {
  const student = await getMyStudent();
  if (!student) return { student: null, enrolments: [] as (Enrolment & { batch: ExamBatch })[] };
  const supabase = await createClient();
  const { data } = await supabase
    .from("exam_batch_enrolments")
    .select(`${ENROLMENT_COLUMNS},batch:exam_batches(${BATCH_COLUMNS})`)
    .eq("student_id", student.id)
    .eq("status", "registered")
    .order("enrolled_at", { ascending: false })
    .limit(50);
  const enrolments = ((data ?? []) as unknown as (Enrolment & { batch: ExamBatch })[]).filter((e) => e.batch);
  return { student, enrolments };
}

export async function getMyEnrolmentForExam(examSlug: string) {
  const { student, enrolments } = await getMyEnrolments();
  const match = enrolments.find((e) => e.batch.examination_slug === examSlug) ?? null;
  return { student, enrolment: match };
}

/** Card entry points for every listed examination (dashboard / registration / page). */
export async function getExamEntries(exams: { slug: string }[]) {
  const { enrolments } = await getMyEnrolments();
  const entries: Record<string, ExamEntry> = {};
  await Promise.all(
    exams.map(async (exam) => {
      const batches = await getBatchesForExam(exam.slug);
      const enrolled = enrolments.find((e) => e.batch.examination_slug === exam.slug)?.batch.slug ?? null;
      entries[exam.slug] = {
        href: examEntryPath(exam.slug, batches, enrolled),
        label: examEntryLabel(batches, enrolled),
      };
    }),
  );
  return entries;
}
