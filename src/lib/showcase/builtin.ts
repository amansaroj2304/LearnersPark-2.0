import type { ShowcaseMentor } from "./types";

/**
 * Built-in homepage mentors.
 *
 * Used ONLY while the `showcase_mentors` table does not exist yet (the
 * 0009/0010 SQL has not been run). Once the table exists the database is the
 * single source of truth and this list is ignored, so admin publish/unpublish
 * always wins.
 */
export const BUILTIN_MENTORS: ShowcaseMentor[] = [
  {
    id: "builtin-sanskar-patel",
    slug: "sanskar-patel",
    full_name: "Sanskar Patel",
    designation: "Mentor — SSB Psychology & Personality",
    qualifications: [
      "B.Tech in Mathematics and Computing, MITS Gwalior",
      "JEE Main — 93 percentile",
      "Class 12 — 93%",
      "CUET UG — 98%",
    ],
    background:
      "Aspiring defence officer and technologist. Undergraduate at Madhav Institute of Technology and Science (MITS), Gwalior, combining advanced mathematics and computing with a consistent record in national defence examinations.\n\n" +
      "Written examinations cleared: CDS 1 2026 · AFCAT 1 2026 · AFCAT 2 2026 · NDA 1 2022 · NDA 2 2022 · NDA 1 2023 · NDA 2 2023.\n\n" +
      "Recommended at 21 SSB Bhopal, 17 SSB Bangalore and 33 SSB Bhopal.\n\n" +
      "SSB boards attended: Jalandhar · Allahabad · Bhopal · NSB Kolkata · Bangalore.",
    expertise: [
      "SSB psychology",
      "TAT",
      "WAT",
      "SRT",
      "Personal interview",
      "GTO tasks",
      "NDA · CDS · AFCAT written exams",
      "Personality development",
    ],
    intro:
      "A highly driven, disciplined aspirant with three SSB recommendations and multiple NDA, CDS and AFCAT clearances — now guiding candidates to build an authentic, confident SSB profile.",
    photo_path: "/mentors/sanskar-patel/profile.webp",
    ssb_photo_path: "/mentors/sanskar-patel/ssb-boards.webp",
    ssb_photo_caption: "Sanskar Patel at SSB boards (chest numbers 15, 10 and 1).",
    linkedin_url: null,
    instagram_url: null,
    website_url: null,
    is_published: true,
    is_sample: false,
    sort_order: 0,
    created_at: "2026-12-21T00:00:00Z",
  },
];

/** PostgREST "table not found" (missing table or stale schema cache). */
export function isMissingTable(error: { code?: string } | null | undefined) {
  return Boolean(error && (error.code === "PGRST205" || error.code === "42P01"));
}
