import "server-only";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { canWrite, getAdminState } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { audit, type Admin } from "@/lib/showcase/admin";

export const EXAMS_TABLE = "written_examinations" as const;
export const EXAMS_ADMIN_PATH = "/admin/exams";

/**
 * Backend permission check for every Written Examination admin action.
 * Same contract as the showcase admin actions: unauthorised -> login page.
 * Database writes additionally pass through RLS (`written_examinations_admin`
 * requires public.is_admin()), so hiding buttons is never the only barrier.
 */
export async function requireExamsAdmin(path: string = EXAMS_ADMIN_PATH): Promise<Admin> {
  const state = await getAdminState();
  if (state.status !== "ok" || !canWrite(state.role)) redirect("/admin/login");
  const service: SupabaseClient | null = getServiceClient();
  if (!service) redirect(`${path}?error=${encodeURIComponent("Database is not configured.")}`);
  return { adminId: state.userId, service };
}

export function examDbError(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === "23505") return "That URL slug is already used by another examination.";
  if (error.code === "42P01" || error.code === "PGRST205") {
    return "Run 0012_written_examination.sql in the Supabase SQL Editor first.";
  }
  return fallback;
}

export { audit };
