"use server";

import { revalidatePath } from "next/cache";
import {
  audit,
  back,
  dbError,
  moveInOrder,
  nextSortOrder,
  removeStoredPhoto,
  requireShowcaseAdmin,
} from "@/lib/showcase/admin";
import { parseMentorForm, type FieldBag } from "@/lib/showcase/types";

const PATH = "/admin/mentors";
const TABLE = "showcase_mentors" as const;

function bag(formData: FormData): FieldBag {
  const out: FieldBag = {};
  formData.forEach((value, key) => {
    if (typeof value === "string") out[key] = value;
  });
  return out;
}

function refreshPublic(slug?: string) {
  revalidatePath("/");
  revalidatePath("/mentors");
  if (slug) revalidatePath(`/mentors/${slug}`);
  revalidatePath(PATH);
}

export async function saveMentor(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const parsed = parseMentorForm(bag(formData));
  if (!parsed.ok) back(PATH, { error: parsed.error });

  const id = String(formData.get("id") ?? "");
  const { data: existing } = id
    ? await admin.service.from(TABLE).select("id,photo_path,is_sample,slug").eq("id", id).maybeSingle()
    : { data: null };
  if (id && !existing) back(PATH, { error: "That mentor no longer exists." });
  if (existing?.is_sample && id) back(PATH, { error: "Sample placeholders cannot be edited. Add a new mentor instead." });

  const record = { ...parsed.values, is_sample: false };

  if (id) {
    const { error } = await admin.service.from(TABLE).update(record).eq("id", id);
    if (error) back(PATH, { error: dbError(error, "Could not save the mentor.") });
    if (existing?.photo_path && existing.photo_path !== record.photo_path) {
      await removeStoredPhoto(admin, existing.photo_path);
    }
    await audit(admin, "mentor.update", "showcase_mentor", id, { is_published: record.is_published });
  } else {
    const sort_order = await nextSortOrder(admin, TABLE);
    const { data, error } = await admin.service.from(TABLE).insert({ ...record, sort_order }).select("id").single();
    if (error) back(PATH, { error: dbError(error, "Could not add the mentor.") });
    await audit(admin, "mentor.create", "showcase_mentor", String(data?.id ?? ""));
  }

  refreshPublic(record.slug);
  back(PATH, { saved: id ? "Mentor profile updated." : "Mentor profile added." });
}

export async function setMentorPublished(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const publish = String(formData.get("publish") ?? "") === "true";
  const { data: mentor } = await admin.service.from(TABLE).select("id,slug,is_sample").eq("id", id).maybeSingle();
  if (!mentor || mentor.is_sample) back(PATH, { error: "That profile cannot be published." });
  const { error } = await admin.service.from(TABLE).update({ is_published: publish }).eq("id", id);
  if (error) back(PATH, { error: "Could not change visibility." });
  await audit(admin, publish ? "mentor.publish" : "mentor.unpublish", "showcase_mentor", id);
  refreshPublic(mentor.slug as string);
  back(PATH, { saved: publish ? "Mentor published." : "Mentor unpublished." });
}

export async function moveMentor(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const direction = String(formData.get("direction") ?? "") === "up" ? "up" : "down";
  await moveInOrder(admin, TABLE, id, direction);
  refreshPublic();
  back(PATH, {});
}

export async function deleteMentor(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const { data: mentor } = await admin.service.from(TABLE).select("id,photo_path,slug,full_name").eq("id", id).maybeSingle();
  if (!mentor) back(PATH, { error: "That mentor no longer exists." });
  const { error } = await admin.service.from(TABLE).delete().eq("id", id);
  if (error) back(PATH, { error: "Could not delete the mentor." });
  await removeStoredPhoto(admin, mentor.photo_path);
  await audit(admin, "mentor.delete", "showcase_mentor", id, { full_name: mentor.full_name });
  refreshPublic(mentor.slug as string);
  back(PATH, { saved: "Mentor deleted." });
}
