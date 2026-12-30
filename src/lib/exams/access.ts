/**
 * ExaminationAccessGuard — the single rule deciding whether an examination's
 * resources (notes, questions, tests, analytics…) may be shown to a student.
 *
 * Pure and unit tested. Server pages, layouts and future resource routes call
 * `examAccess()` and render the Coming Soon / not-found experience otherwise.
 * It is the second line of defence: RLS hides Disabled rows, and resource
 * tables added in the future must be joined on `examinations.status`.
 */
import type { Examination } from "./types";

export type ExamAudience = { isAdmin?: boolean };

export type ExamAccess =
  | { allowed: true; kind: "public" }
  | { allowed: true; kind: "admin_preview" }
  | { allowed: false; kind: "not_visible" | "coming_soon" };

export function examAccess(exam: Pick<Examination, "status"> | null | undefined, audience: ExamAudience = {}): ExamAccess {
  if (!exam) return { allowed: false, kind: "not_visible" };
  if (exam.status === "active") return { allowed: true, kind: "public" };
  if (audience.isAdmin && exam.status === "coming_soon") return { allowed: true, kind: "admin_preview" };
  if (exam.status === "coming_soon") return { allowed: false, kind: "coming_soon" };
  return { allowed: false, kind: "not_visible" };
}

/** May the detail page (coming-soon or resource page) be rendered at all? */
export function canViewExamPage(access: ExamAccess) {
  return access.allowed || access.kind === "coming_soon";
}

/** May examination resources (study material, tests, progress) be opened? */
export function canOpenResources(access: ExamAccess) {
  return access.allowed && access.kind === "public";
}

/**
 * Future resource route convention, e.g. `/written-examination/nda/notes/…`.
 * Any path below the examination's slug that is not the detail page itself is
 * a resource and must pass `canOpenResources`.
 */
export function isResourcePath(slug: string, pathname: string) {
  const base = `/written-examination/${slug}`;
  return pathname !== base && pathname !== `${base}/` && pathname.startsWith(`${base}/`);
}
