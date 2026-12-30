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
import { MAX_HERO_SLIDES, parseHeroSettingsForm, parseHeroSlideForm, type FieldBag } from "@/lib/hero/types";

const PATH = "/admin/homepage";
const SLIDES = "hero_carousel_slides" as const;

function bag(formData: FormData): FieldBag {
  const out: FieldBag = {};
  formData.forEach((value, key) => {
    if (typeof value === "string") out[key] = value;
  });
  return out;
}

const missingTable = { error: "Run 0012_hero_carousel.sql in the Supabase SQL Editor first." };

export async function createHeroUploadTarget(
  ext: string,
): Promise<{ ok: true; target: UploadTarget } | { ok: false; message: string }> {
  const admin = await requireShowcaseAdmin(PATH);
  return createImageUploadTarget(admin, "hero", ext);
}

export async function saveHeroSettings(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const parsed = parseHeroSettingsForm(bag(formData));
  if (!parsed.ok) back(PATH, { error: parsed.error });
  const { error } = await admin.service
    .from("hero_carousel_settings")
    .upsert({ id: 1, ...parsed.values, updated_at: new Date().toISOString() });
  if (error) back(PATH, { error: dbError(error, missingTable.error) });
  await audit(admin, "hero.settings", "hero_carousel", "1", parsed.values);
  revalidatePath("/");
  back(PATH, { saved: "Slideshow settings saved." });
}

export async function saveHeroSlide(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const parsed = parseHeroSlideForm(bag(formData));
  if (!parsed.ok) back(PATH, { error: parsed.error });

  const id = String(formData.get("id") ?? "");
  const { data: existing } = id
    ? await admin.service.from(SLIDES).select("id,image_path,mobile_image_path").eq("id", id).maybeSingle()
    : { data: null };
  if (id && !existing) back(PATH, { error: "That slide no longer exists." });

  if (id) {
    const rest = parsed.values;
    const { error } = await admin.service.from(SLIDES).update(rest).eq("id", id);
    if (error) back(PATH, { error: dbError(error, missingTable.error) });
    if (existing?.image_path && existing.image_path !== rest.image_path) await removeStoredPhoto(admin, existing.image_path);
    if (existing?.mobile_image_path && existing.mobile_image_path !== rest.mobile_image_path) {
      await removeStoredPhoto(admin, existing.mobile_image_path);
    }
    await audit(admin, "hero.slide.update", "hero_slide", id, { is_active: rest.is_active });
  } else {
    const { count } = await admin.service.from(SLIDES).select("id", { count: "exact", head: true });
    if ((count ?? 0) >= MAX_HERO_SLIDES) back(PATH, { error: `The carousel holds up to ${MAX_HERO_SLIDES} banner slides.` });
    const sort_order = await nextSortOrder(admin, SLIDES);
    const { data, error } = await admin.service.from(SLIDES).insert({ ...parsed.values, sort_order }).select("id").single();
    if (error) back(PATH, { error: dbError(error, missingTable.error) });
    await audit(admin, "hero.slide.create", "hero_slide", String(data?.id ?? ""));
  }

  revalidatePath("/");
  back(PATH, { saved: id ? "Slide updated." : "Slide added." });
}

export async function setHeroSlideActive(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "") === "true";
  const { error } = await admin.service.from(SLIDES).update({ is_active: active }).eq("id", id);
  if (error) back(PATH, { error: "Could not change the slide." });
  await audit(admin, active ? "hero.slide.activate" : "hero.slide.deactivate", "hero_slide", id);
  revalidatePath("/");
  back(PATH, { saved: active ? "Slide is live in the carousel." : "Slide hidden from the carousel." });
}

export async function moveHeroSlide(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const direction = String(formData.get("direction") ?? "") === "up" ? "up" : "down";
  await moveInOrder(admin, SLIDES, String(formData.get("id") ?? ""), direction);
  revalidatePath("/");
  back(PATH, {});
}

export async function deleteHeroSlide(formData: FormData) {
  const admin = await requireShowcaseAdmin(PATH);
  const id = String(formData.get("id") ?? "");
  const { data: slide } = await admin.service
    .from(SLIDES)
    .select("id,image_path,mobile_image_path,heading")
    .eq("id", id)
    .maybeSingle();
  if (!slide) back(PATH, { error: "That slide no longer exists." });
  const { error } = await admin.service.from(SLIDES).delete().eq("id", id);
  if (error) back(PATH, { error: "Could not delete the slide." });
  await removeStoredPhoto(admin, slide.image_path);
  await removeStoredPhoto(admin, slide.mobile_image_path);
  await audit(admin, "hero.slide.delete", "hero_slide", id, { heading: slide.heading });
  revalidatePath("/");
  back(PATH, { saved: "Slide deleted." });
}
