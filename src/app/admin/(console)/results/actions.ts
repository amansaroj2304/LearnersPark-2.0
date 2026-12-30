"use server";

import { revalidatePath } from "next/cache";
import {
  audit,
  back,
  createImageUploadTarget,
  dbError,
  moveInOrder,
  nextSortOrder,
  removeStoredPhoto,
  requireShowcaseAdmin,
  type UploadTarget,
} from "@/lib/showcase/admin";
import { parseStoryForm, type FieldBag } from "@/lib/showcase/types";

const PATH = "/admin/results";
const TABLE = "success_stories" as const;

function bag(formData: FormData): FieldBag {
  const out: FieldBag = {};
  formData.forEach((value, key) => {
    if (typeof value === "string") out[key] = value;
  });
  return out;
}

function refreshPublic() {
  revalidatePath("/");
  revalidatePath(PATH);
}

export async function createUploadTarget(
  kind: "results" | "mentors" | "exams" | "hero",
  ext: string,
): Promise<{ ok: true; target: UploadTarget } | { ok: false; message: string }> {
  const admin = await requireShowcaseAdmin(PATH);
  if (kind !== "results" && kind !== "mentors" && kind !== "exams" && kind !== "hero") return { ok: false, message: "Unknown image type." };
  return createImageUploadTarget(admin, kind, ext);
}

export async function saveStory(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const parsed = parseStoryForm(bag(formData));
  if (!parsed.ok) back(PATH, { error: parsed.error });

  const id = String(formData.get("id") ?? "");
  const { data: existing } = id
    ? await admin.service.from(TABLE).select("id,photo_path,is_sample").eq("id", id).maybeSingle()
    : { data: null };

  if (id && !existing) back(PATH, { error: "That story no longer exists." });
  if (existing?.is_sample && id) {
    // Saving a sample turns it into a real record; it stays hidden until consent + publish.
    back(PATH, { error: "Sample placeholders cannot be edited. Add a new story instead." });
  }

  const record = { ...parsed.values, is_sample: false };

  if (id) {
    const { error } = await admin.service.from(TABLE).update(record).eq("id", id);
    if (error) back(PATH, { error: dbError(error, "Could not save the story.") });
    if (existing?.photo_path && existing.photo_path !== record.photo_path) {
      await removeStoredPhoto(admin, existing.photo_path);
    }
    await audit(admin, "result.update", "success_story", id, { is_published: record.is_published });
  } else {
    const sort_order = await nextSortOrder(admin, TABLE);
    const { data, error } = await admin.service.from(TABLE).insert({ ...record, sort_order }).select("id").single();
    if (error) back(PATH, { error: dbError(error, "Could not add the story.") });
    await audit(admin, "result.create", "success_story", String(data?.id ?? ""));
  }

  refreshPublic();
  back(PATH, { saved: id ? "Story updated." : "Story added." });
}

export async function setStoryPublished(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const publish = String(formData.get("publish") ?? "") === "true";
  const { data: story } = await admin.service
    .from(TABLE)
    .select("id,consent_obtained,is_sample")
    .eq("id", id)
    .maybeSingle();
  if (!story || story.is_sample) back(PATH, { error: "That story cannot be published." });
  if (publish && !story.consent_obtained) {
    back(PATH, { error: "Record the candidate's consent before publishing this story." });
  }
  const { error } = await admin.service.from(TABLE).update({ is_published: publish }).eq("id", id);
  if (error) back(PATH, { error: "Could not change visibility." });
  await audit(admin, publish ? "result.publish" : "result.unpublish", "success_story", id);
  refreshPublic();
  back(PATH, { saved: publish ? "Story published." : "Story unpublished." });
}

export async function moveStory(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const direction = String(formData.get("direction") ?? "") === "up" ? "up" : "down";
  await moveInOrder(admin, TABLE, id, direction);
  refreshPublic();
  back(PATH, {});
}

export async function deleteStory(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const { data: story } = await admin.service.from(TABLE).select("id,photo_path,full_name").eq("id", id).maybeSingle();
  if (!story) back(PATH, { error: "That story no longer exists." });
  const { error } = await admin.service.from(TABLE).delete().eq("id", id);
  if (error) back(PATH, { error: "Could not delete the story." });
  await removeStoredPhoto(admin, story.photo_path);
  await audit(admin, "result.delete", "success_story", id, { full_name: story.full_name });
  refreshPublic();
  back(PATH, { saved: "Story deleted." });
}
