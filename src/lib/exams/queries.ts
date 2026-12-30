import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/supabase/service";
import { isMissingTable } from "@/lib/showcase/builtin";
import {
  DEFAULT_EXAMINATIONS,
  EXAM_COLUMNS,
  publicExaminations,
  type Examination,
  type ExamStatus,
} from "./types";

/** Missing table or unusable credentials: show the built-in configuration. */
function isUnavailable(error: { code?: string; message?: string } | null | undefined) {
  if (isMissingTable(error)) return true;
  if (!error) return false;
  return ["401", "403", "PGRST300", "PGRST301"].includes(String(error.code ?? "")) ||
    /invalid api key|jwt|unauthori[sz]ed|not configured/i.test(error.message ?? "");
}

function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

function defaults() {
  return DEFAULT_EXAMINATIONS.map((e) => ({ ...e }));
}

function normalize(row: Record<string, unknown>): Examination {
  return {
    ...(row as unknown as Examination),
    focus_areas: (row.focus_areas as string[]) ?? [],
    services: (row.services as string[]) ?? [],
    enabled_modules: (row.enabled_modules as string[]) ?? [],
    status: row.status as ExamStatus,
  };
}

/**
 * Public list (never Disabled), in display order. Falls back to the built-in
 * configuration while 0012 has not been applied or the database is
 * unreachable. Never throws.
 */
export async function getExaminations(): Promise<Examination[]> {
  if (!isConfigured()) return defaults();
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("written_examinations")
      .select(EXAM_COLUMNS)
      .neq("status", "disabled")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(24);
    if (error) return isUnavailable(error) ? defaults() : [];
    return publicExaminations((data ?? []).map(normalize));
  } catch {
    return defaults();
  }
}

/** Any visible status, including Disabled, for the admin console (service role). */
export async function getAllExaminations(): Promise<Examination[]> {
  const service = getServiceClient();
  if (!service) return [];
  const { data, error } = await service
    .from("written_examinations")
    .select(EXAM_COLUMNS)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) return [];
  return (data ?? []).map(normalize);
}

/** One examination by slug; Disabled rows are hidden from students. */
export async function getExaminationBySlug(slug: string): Promise<Examination | null> {
  if (!isConfigured()) return defaults().find((e) => e.slug === slug) ?? null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("written_examinations")
      .select(EXAM_COLUMNS)
      .eq("slug", slug)
      .neq("status", "disabled")
      .maybeSingle();
    if (error) return isUnavailable(error) ? (defaults().find((e) => e.slug === slug) ?? null) : null;
    return data ? normalize(data) : null;
  } catch {
    return defaults().find((e) => e.slug === slug) ?? null;
  }
}

/** Admin preview: any status (service role, called only after an admin check). */
export async function getExaminationForAdmin(slug: string): Promise<Examination | null> {
  const service = getServiceClient();
  if (!service) return null;
  const { data, error } = await service
    .from("written_examinations")
    .select(EXAM_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  return normalize(data);
}
