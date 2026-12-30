"use server";

import { revalidatePath } from "next/cache";
import { back } from "@/lib/showcase/admin";
import { audit, requireExamsAdmin } from "@/lib/exams/admin";
import { batchDashboardPath, batchPath } from "@/lib/exams/batches";
import { EXAM_SLUGS } from "@/lib/exams/slugs";

const PATH = "/admin/exams/batches";
const BATCHES = "exam_batches";
const ENROLMENTS = "exam_batch_enrolments";

function batchError(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === "23505") return "That batch URL is already used for this examination.";
  if (error.code === "42P01" || error.code === "PGRST205") return "Run 0013_written_exam_batches.sql in the Supabase SQL Editor first.";
  if (error.code === "23514") return "Check the capacity (1–500) and dates.";
  return fallback;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function refresh(examSlug: string, batchSlug?: string) {
  revalidatePath(PATH);
  revalidatePath(`/written-examination/${examSlug}`);
  if (batchSlug) revalidatePath(batchPath(examSlug, batchSlug));
  revalidatePath(batchDashboardPath(examSlug));
}

export async function saveBatch(formData: FormData) {
  const admin = await requireExamsAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const examSlug = String(formData.get("examSlug") ?? "");
  if (!(EXAM_SLUGS as readonly string[]).includes(examSlug)) back(PATH, { error: "Unknown examination." });

  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (name.length < 2) back(PATH, { error: "Batch name is required." });
  const description = String(formData.get("description") ?? "").trim().slice(0, 600) || null;
  const startsOn = String(formData.get("startsOn") ?? "").trim() || null;
  if (startsOn && !/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) back(PATH, { error: "Start date must be a date." });
  const capacityRaw = String(formData.get("capacity") ?? "").trim();
  const capacity = capacityRaw === "" ? null : Number(capacityRaw);
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 500)) {
    back(PATH, { error: "Capacity must be a whole number between 1 and 500, or blank for unlimited." });
  }
  const status = String(formData.get("registrationStatus") ?? "open") === "closed" ? "closed" : "open";

  if (id) {
    const { data: existing } = await admin.service.from(BATCHES).select("id,slug,examination_slug").eq("id", id).maybeSingle();
    if (!existing) back(PATH, { error: "That batch no longer exists." });
    const { error } = await admin.service
      .from(BATCHES)
      .update({ name, description, starts_on: startsOn, capacity, registration_status: status })
      .eq("id", id);
    if (error) back(PATH, { error: batchError(error, "Could not save the batch.") });
    await audit(admin, "exam.batch.update", "exam_batch", id, { name, capacity, registration_status: status });
    refresh(existing.examination_slug as string, existing.slug as string);
    back(PATH, { saved: `${name} saved.` });
  }

  const slug = slugify(String(formData.get("slug") ?? "") || name);
  if (!slug) back(PATH, { error: "Batch URL slug is required." });
  const { error } = await admin.service.from(BATCHES).insert({
    examination_slug: examSlug,
    slug,
    name,
    description,
    starts_on: startsOn,
    capacity,
    registration_status: status,
    sort_order: Math.floor(Date.now() / 1000) % 100000,
  });
  if (error) back(PATH, { error: batchError(error, "Could not create the batch.") });
  await audit(admin, "exam.batch.create", "exam_batch", `${examSlug}/${slug}`, { name, capacity });
  refresh(examSlug, slug);
  back(PATH, { saved: `${name} created.` });
}

export async function cancelEnrolment(formData: FormData) {
  const admin = await requireExamsAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const { data: row } = await admin.service
    .from(ENROLMENTS)
    .select("id,batch_id,status,exam_batches(examination_slug,slug)")
    .eq("id", id)
    .maybeSingle<{ id: string; batch_id: string; status: string; exam_batches: { examination_slug: string; slug: string } | null }>();
  if (!row) back(PATH, { error: "That registration no longer exists." });
  const status = row.status === "cancelled" ? "registered" : "cancelled";
  const { error } = await admin.service.from(ENROLMENTS).update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) back(PATH, { error: batchError(error, "Could not update the registration.") });
  await audit(admin, "exam.batch.enrolment", "exam_batch_enrolment", id, { status });
  if (row.exam_batches) refresh(row.exam_batches.examination_slug, row.exam_batches.slug);
  back(PATH, { saved: status === "cancelled" ? "Registration cancelled." : "Registration restored." });
}
