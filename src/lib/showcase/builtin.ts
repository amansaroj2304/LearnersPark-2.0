import type { ShowcaseMentor } from "./types";

/**
 * Built-in homepage mentors and distinguished guests.
 *
 * Used ONLY while the `showcase_mentors` table does not exist yet (the 0009/
 * 0010/0011 SQL has not been run). Once the table exists the database is the
 * single source of truth and this list is ignored, so admin publish/unpublish
 * always wins.
 */
const base = {
  ssb_photo_path: null,
  ssb_photo_caption: null,
  linkedin_url: null,
  instagram_url: null,
  website_url: null,
  is_published: true,
  is_sample: false,
  created_at: "2026-12-21T00:00:00Z",
} as const;

export const BUILTIN_MENTORS: ShowcaseMentor[] = [
  {
    ...base,
    id: "builtin-aman-saroj-gopal",
    slug: "aman-saroj-gopal",
    full_name: "Aman Saroj Gopal",
    designation: "Founder & Mentor — Learners Park",
    qualifications: [
      "M.Sc",
      "B.Sc",
      "B.Ed",
      "NDA — recommended (2016)",
      "CDSE — cleared",
      "AFCAT — cleared",
    ],
    background:
      "Founder of Learners Park, Gwalior, and former scientist at the Defence Research and Development Organisation (DRDO).\n\n" +
      "2016 — Recommended for NDA.\n" +
      "2017 — Cleared Air Force X & Y, Navy AA & SSR and Indian Coast Guard examinations.\n" +
      "2018–2020 — Cleared CDSE and AFCAT.\n\n" +
      "Works with Sabre Officers Defence Academy and Abhilasha Classes, Gwalior.",
    expertise: [
      "SSB interview",
      "NDA · CDSE · AFCAT",
      "Officer-like qualities",
      "Psychology & personality",
      "Leadership & discipline",
    ],
    intro:
      "Combines military discipline, scientific thinking and first-hand experience of defence examinations to guide aspirants through calm, deliberate preparation.",
    photo_path: "/mentors/aman-saroj-gopal/profile.webp",
    is_guest: false,
    sort_order: 0,
  },
  {
    ...base,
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
    is_guest: false,
    sort_order: 1,
  },
  {
    ...base,
    id: "builtin-vice-admiral-ms-pawar",
    slug: "vice-admiral-ms-pawar",
    full_name: "Vice Admiral M. S. Pawar, PVSM, AVSM, VSM (Retd.)",
    designation: "Distinguished guest — Indian Navy",
    qualifications: [
      "Sainik School Korukonda alumnus",
      "PVSM (2021) · AVSM (2016) · VSM (2011)",
    ],
    background:
      "Former Deputy Chief of the Naval Staff of the Indian Navy, who assumed the appointment in January 2019. " +
      "His presidential awards include the Param Vishisht Seva Medal (2021), Ati Vishisht Seva Medal (2016) and Vishisht Seva Medal (2011).",
    expertise: ["Leadership", "Officer-like qualities", "Indian Navy careers", "SSB perspective"],
    intro: "Met and interacted with our aspirants and shared his experience of leadership in the Indian Navy.",
    photo_path: "/mentors/vice-admiral-ms-pawar/profile.webp",
    is_guest: true,
    sort_order: 2,
  },
  {
    ...base,
    id: "builtin-lt-gen-dushyant-singh",
    slug: "lt-gen-dushyant-singh",
    full_name: "Lt Gen Dushyant Singh, PVSM, AVSM (Retd.)",
    designation: "Distinguished guest — Indian Army",
    qualifications: ["Alumnus, National Defence College", "PVSM · AVSM"],
    background:
      "Commissioned into the 9th Battalion, the Maratha Light Infantry, in December 1981. Alumnus of the National Defence College. " +
      "Director General, Centre for Land Warfare Studies (CLAWS).",
    expertise: ["Leadership", "Officer-like qualities", "Indian Army careers", "Internal security"],
    intro: "Met and interacted with our aspirants and shared his perspective on soldiering and officer leadership.",
    photo_path: "/mentors/lt-gen-dushyant-singh/profile.webp",
    is_guest: true,
    sort_order: 3,
  },
  {
    ...base,
    id: "builtin-air-vice-marshal-anil-golani",
    slug: "air-vice-marshal-anil-golani",
    full_name: "Air Vice Marshal Anil Golani, VSM (Retd.)",
    designation: "Distinguished guest — Indian Air Force",
    qualifications: [
      "Qualified Flying Instructor, Royal College of Defence Studies (London) alumnus",
      "VSM",
    ],
    background:
      "Veteran fighter pilot commissioned into the Indian Air Force in 1982; qualified flying instructor, instrument rating instructor and examiner; retired in 2019. " +
      "Director General, Centre for Aerospace Power and Strategic Studies (CAPSS), New Delhi.",
    expertise: ["Leadership", "Flying branch", "Indian Air Force careers", "Officer-like qualities"],
    intro: "Met and interacted with our aspirants and shared his experience of nearly four decades in military aviation.",
    photo_path: "/mentors/air-vice-marshal-anil-golani/profile.webp",
    is_guest: true,
    sort_order: 4,
  },
];

/** PostgREST "table not found" (missing table or stale schema cache). */
export function isMissingTable(error: { code?: string } | null | undefined) {
  return Boolean(error && (error.code === "PGRST205" || error.code === "42P01"));
}
