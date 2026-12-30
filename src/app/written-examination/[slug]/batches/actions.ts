"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { batchDashboardPath, batchPath, enrolmentErrorMessage, parseRegistration } from "@/lib/exams/batches";
import { getMyStudent } from "@/lib/exams/batch-queries";
import { EXAM_SLUGS } from "@/lib/exams/slugs";

/**
 * Register the signed-in student for an examination batch. Reuses the
 * existing LearnSSB student account (`students` row) — no second account,
 * no second profile. Same registration pattern as mentorship onboarding.
 */
export async function registerForBatch(formData: FormData) {
  const examSlug = String(formData.get("examSlug") ?? "");
  const batchSlug = String(formData.get("batchSlug") ?? "");
  const batchId = String(formData.get("batchId") ?? "");
  if (!(EXAM_SLUGS as readonly string[]).includes(examSlug) || !batchSlug) redirect("/written-examination");

  const path = batchPath(examSlug, batchSlug);
  const fail: (message: string) => never = (message) => redirect(`${path}?error=${encodeURIComponent(message)}`);

  const student = await getMyStudent();
  if (!student) redirect(`/login?next=${encodeURIComponent(path)}`);

  const bag: Record<string, string | undefined> = {};
  formData.forEach((value, key) => {
    if (typeof value === "string") bag[key] = value;
  });
  const parsed = parseRegistration(bag);
  if (!parsed.ok) fail(parsed.error);

  const supabase = await createClient();
  // Keep the one shared student profile up to date.
  await supabase
    .from("students")
    .update({ full_name: parsed.values.full_name, mobile: parsed.values.mobile, updated_at: new Date().toISOString() })
    .eq("id", student.id);

  const { error } = await supabase.from("exam_batch_enrolments").insert({
    batch_id: batchId,
    student_id: student.id,
    ...parsed.values,
  });

  if (error) {
    const message = enrolmentErrorMessage(error);
    if (message !== "ALREADY_REGISTERED") fail(message);
  }

  revalidatePath(path);
  revalidatePath(batchDashboardPath(examSlug));
  redirect(`${batchDashboardPath(examSlug)}?welcome=1`);
}
