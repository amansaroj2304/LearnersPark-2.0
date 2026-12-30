"use server";

import { revalidatePath } from "next/cache";
import { back } from "@/lib/showcase/admin";
import { audit, examDbError, EXAMS_ADMIN_PATH as PATH, EXAMS_TABLE as TABLE, requireExamsAdmin } from "@/lib/exams/admin";
import { parseExamForm, parseStatus, STATUS_LABEL, type FieldBag } from "@/lib/exams/types";

function bag(formData: FormData): FieldBag {
  const out: FieldBag = {};
  formData.forEach((value, key) => {
    if (typeof value !== "string") return;
    if (key === "enabledModules") {
      const prev = out[key];
      out[key] = Array.isArray(prev) ? [...prev, value] : prev ? [prev, value] : [value];
    } else {
      out[key] = value;
    }
  });
  return out;
}

function refreshPublic(slug?: string) {
  revalidatePath("/");
  revalidatePath("/written-examination");
  if (slug) revalidatePath(`/written-examination/${slug}`);
  revalidatePath(PATH);
}

export async function saveExamination(formData: FormData) {
  const admin = await requireExamsAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) back(PATH, { error: "Unknown examination." });

  const parsed = parseExamForm(bag(formData));
  if (!parsed.ok) back(PATH, { error: parsed.error });

  const { data: existing } = await admin.service
    .from(TABLE)
    .select("id,slug,banner_path")
    .eq("id", id)
    .maybeSingle();
  if (!existing) back(PATH, { error: "That examination no longer exists." });

  const { error } = await admin.service.from(TABLE).update(parsed.values).eq("id", id);
  if (error) back(PATH, { error: examDbError(error, "Could not save the examination.") });

  // Remove a replaced banner so the bucket stays tidy.
  if (existing.banner_path && existing.banner_path !== parsed.values.banner_path) {
    try {
      await admin.service.storage.from("site-assets").remove([existing.banner_path as string]);
    } catch {
      /* the record change already succeeded */
    }
  }

  await audit(admin, "exam.update", "written_examination", id, {
    abbreviation: parsed.values.abbreviation,
    launch_date: parsed.values.launch_date,
  });
  refreshPublic(existing.slug as string);
  back(PATH, { saved: `${parsed.values.abbreviation} details saved.` });
}

export async function setExaminationStatus(formData: FormData) {
  const admin = await requireExamsAdmin();
  const id = String(formData.get("id") ?? "");
  const status = parseStatus(String(formData.get("status") ?? ""));
  if (!status) back(PATH, { error: "Unknown status." });

  const { data: exam } = await admin.service.from(TABLE).select("id,slug,abbreviation,status").eq("id", id).maybeSingle();
  if (!exam) back(PATH, { error: "That examination no longer exists." });

  const { error } = await admin.service.from(TABLE).update({ status }).eq("id", id);
  if (error) back(PATH, { error: "Could not change the status." });

  await audit(admin, "exam.status", "written_examination", id, { from: exam.status, to: status });
  refreshPublic(exam.slug as string);
  back(PATH, { saved: `${exam.abbreviation} is now ${STATUS_LABEL[status]}.` });
}

export async function moveExamination(formData: FormData) {
  const admin = await requireExamsAdmin();
  const id = String(formData.get("id") ?? "");
  const direction = String(formData.get("direction") ?? "") === "up" ? -1 : 1;

  const { data } = await admin.service.from(TABLE).select("id,sort_order,created_at").order("sort_order").limit(100);
  const rows = (data ?? []) as { id: string; sort_order: number; created_at: string }[];
  const index = rows.findIndex((r) => r.id === id);
  const swap = index + direction;
  if (index < 0 || swap < 0 || swap >= rows.length) back(PATH, {});

  const reordered = [...rows];
  [reordered[index], reordered[swap]] = [reordered[swap], reordered[index]];
  await Promise.all(
    reordered.map((row, position) =>
      row.sort_order === position ? null : admin.service.from(TABLE).update({ sort_order: position }).eq("id", row.id),
    ),
  );
  await audit(admin, "exam.reorder", "written_examination", id, { direction: direction < 0 ? "up" : "down" });
  refreshPublic();
  back(PATH, {});
}
