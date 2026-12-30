import "server-only";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { canWrite, getAdminState } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { SHOWCASE_BUCKET } from "./types";

export type Admin = { adminId: string; service: SupabaseClient };

/** Same contract as the mentorship admin actions: unauthorised -> login page. */
export async function requireShowcaseAdmin(path: string): Promise<Admin> {
  const state = await getAdminState();
  if (state.status !== "ok" || !canWrite(state.role)) redirect("/admin/login");
  const service = getServiceClient();
  if (!service) redirect(`${path}?error=${encodeURIComponent("Database is not configured.")}`);
  return { adminId: state.userId, service };
}

export function back(path: string, params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(`${path}?${qs}`);
}

export async function audit(
  admin: Admin,
  action: string,
  targetType: string,
  targetId: string,
  metadata?: Record<string, unknown>,
) {
  await admin.service.from("audit_log").insert({
    admin_id: admin.adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    metadata: metadata ?? null,
  });
}

/** Human message for a unique violation (duplicate mentor slug) or other DB errors. */
export function dbError(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === "23505") return "That profile URL is already used by another mentor.";
  if (error.code === "42P01") return "Run 0009_homepage_showcase.sql in the Supabase SQL Editor first.";
  return fallback;
}

export type UploadTarget = { path: string; token: string };

/**
 * Signed upload URL for a public showcase image. Compression happens in the
 * browser (WebP, max 1600 px) before this is called, so the file that lands in
 * storage is already small.
 */
export async function createImageUploadTarget(
  admin: Admin,
  kind: "results" | "mentors" | "exams" | "hero",
  ext: string,
): Promise<{ ok: true; target: UploadTarget } | { ok: false; message: string }> {
  const safeExt = ext.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "webp";
  const path = `${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const { data, error } = await admin.service.storage.from(SHOWCASE_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, message: error?.message ?? "Could not prepare the upload." };
  return { ok: true, target: { path: data.path, token: data.token } };
}

/** Best effort: remove a replaced or deleted photo so the bucket stays tidy. */
export async function removeStoredPhoto(admin: Admin, path: string | null | undefined) {
  if (!path) return;
  try {
    await admin.service.storage.from(SHOWCASE_BUCKET).remove([path]);
  } catch {
    /* the record change already succeeded; an orphaned file is harmless */
  }
}

/** Swap sort_order with the previous/next record in the same table. */
export async function moveInOrder(admin: Admin, table: "success_stories" | "showcase_mentors" | "hero_carousel_slides", id: string, direction: "up" | "down") {
  const { data } = await admin.service
    .from(table)
    .select(table === "hero_carousel_slides" ? "id,sort_order,created_at" : "id,sort_order,created_at,is_sample")
    .limit(500);
  type Row = { id: string; sort_order: number; created_at: string; is_sample?: boolean };
  // Samples last, then homepage order (same rule as inAdminOrder).
  const rows = [...((data ?? []) as unknown as Row[])].sort((a, b) => {
    const sample = Number(a.is_sample ?? false) - Number(b.is_sample ?? false);
    return sample || a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at);
  });
  const index = rows.findIndex((r) => r.id === id);
  if (index < 0) return false;
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (swapWith < 0 || swapWith >= rows.length) return false;

  // Normalise the whole list so equal sort_order values never block a move.
  const reordered = [...rows];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];
  await Promise.all(
    reordered.map((row: Row, position: number) =>
      row.sort_order === position ? null : admin.service.from(table).update({ sort_order: position }).eq("id", row.id),
    ),
  );
  return true;
}

/** Next free position at the end of the list. */
export async function nextSortOrder(admin: Admin, table: "success_stories" | "showcase_mentors" | "hero_carousel_slides") {
  const { data } = await admin.service.from(table).select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const top = (data?.[0] as { sort_order: number } | undefined)?.sort_order ?? -1;
  return top + 1;
}
