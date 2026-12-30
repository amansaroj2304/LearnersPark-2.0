/**
 * Written Examination domain: central examination configuration.
 *
 * Pure helpers only (no React, no Supabase) so they can be unit tested with
 * `npm test`. Database access lives in `./queries`, access rules in
 * `./access`, admin mutations in `./admin`.
 *
 * Examination status is defined in exactly one place (here + the
 * `written_examinations` table). Every page, card, badge and guard reads it
 * from `getExaminations()` so an examination can be activated from
 * /admin/exams without touching any code.
 */

export const EXAM_BUCKET = "site-assets";
export const MAX_BANNER_BYTES = 5 * 1024 * 1024;

export type ExamStatus = "coming_soon" | "active" | "disabled";
export const EXAM_STATUSES: ExamStatus[] = ["coming_soon", "active", "disabled"];

export const STATUS_LABEL: Record<ExamStatus, string> = {
  coming_soon: "Coming Soon",
  active: "Active",
  disabled: "Disabled",
};

export type Examination = {
  id: string;
  slug: string;
  abbreviation: string;
  full_name: string;
  intro: string;
  description: string | null;
  focus_areas: string[];
  services: string[];
  services_label: string;
  banner_path: string | null;
  status: ExamStatus;
  launch_date: string | null;
  enabled_modules: string[];
  source_references: string | null;
  verified_on: string | null;
  sort_order: number;
  created_at?: string;
};

export const EXAM_COLUMNS =
  "id,slug,abbreviation,full_name,intro,description,focus_areas,services,services_label,banner_path,status,launch_date,enabled_modules,source_references,verified_on,sort_order,created_at";

/**
 * Modules each examination can support in the future. Ids are stored in
 * `written_examinations.enabled_modules`; nothing is published until the
 * examination is Active and the module has content behind it.
 */
export const RESOURCE_MODULES = [
  { id: "overview", label: "Examination Overview" },
  { id: "eligibility", label: "Eligibility" },
  { id: "syllabus", label: "Official Syllabus" },
  { id: "pattern", label: "Examination Pattern" },
  { id: "study_material", label: "Subject-wise Study Material" },
  { id: "notes", label: "Chapter-wise Notes" },
  { id: "video_lectures", label: "Video Lectures" },
  { id: "practice_questions", label: "Topic-wise Practice Questions" },
  { id: "previous_year", label: "Previous Year Questions" },
  { id: "chapter_tests", label: "Chapter Tests" },
  { id: "sectional_tests", label: "Sectional Tests" },
  { id: "mock_tests", label: "Full-length Mock Tests" },
  { id: "daily_practice", label: "Daily Practice Sets" },
  { id: "current_affairs", label: "Current Affairs" },
  { id: "revision_notes", label: "Revision Notes" },
  { id: "formula_sheets", label: "Formula Sheets" },
  { id: "bookmarks", label: "Bookmarks" },
  { id: "saved_questions", label: "Saved Questions" },
  { id: "analytics", label: "Performance Analytics" },
  { id: "progress", label: "Student Progress Tracking" },
] as const;

export type ResourceModuleId = (typeof RESOURCE_MODULES)[number]["id"];

export function moduleLabel(id: string) {
  return RESOURCE_MODULES.find((m) => m.id === id)?.label ?? id;
}

export function cleanModuleIds(values: string[] | null | undefined) {
  const known = new Set<string>(RESOURCE_MODULES.map((m) => m.id));
  return Array.from(new Set((values ?? []).filter((v) => known.has(v))));
}

export function isExamStatus(value: unknown): value is ExamStatus {
  return typeof value === "string" && (EXAM_STATUSES as string[]).includes(value);
}

// ---------------------------------------------------------------------------
// Built-in configuration — used only when the table does not exist yet, so the
// section renders correctly on a deployment where 0012 has not been run.
// Once the table exists, the database is the single source of truth.
// ---------------------------------------------------------------------------

export const DEFAULT_EXAMINATIONS: Examination[] = [
  {
    id: "default-nda",
    slug: "nda",
    abbreviation: "NDA",
    full_name: "National Defence Academy Examination",
    intro:
      "Build your foundation for entry into India's premier tri-service officer training institution through structured written examination preparation.",
    description: "Structured written examination preparation for NDA aspirants.",
    focus_areas: ["Mathematics", "General Ability Test", "English", "General Knowledge"],
    services: ["Army", "Navy", "Air Force"],
    services_label: "Applicable services",
    banner_path: null,
    status: "active",
    launch_date: null,
    enabled_modules: [
      "overview",
      "eligibility",
      "syllabus",
      "pattern",
      "study_material",
      "practice_questions",
      "previous_year",
      "mock_tests",
      "current_affairs",
      "analytics",
    ],
    source_references: null,
    verified_on: null,
    sort_order: 1,
  },
  {
    id: "default-cdse",
    slug: "cdse",
    abbreviation: "CDSE",
    full_name: "Combined Defence Services Examination",
    intro:
      "Prepare for officer-entry written examinations through dedicated learning pathways designed around the requirements of different defence academies.",
    description: "Dedicated written examination preparation pathways for defence academy aspirants.",
    focus_areas: ["English", "General Knowledge", "Elementary Mathematics"],
    services: ["IMA", "INA", "AFA", "OTA"],
    services_label: "Applicable academies",
    banner_path: null,
    status: "coming_soon",
    launch_date: null,
    enabled_modules: [],
    source_references: null,
    verified_on: null,
    sort_order: 2,
  },
  {
    id: "default-afcat",
    slug: "afcat",
    abbreviation: "AFCAT",
    full_name: "Air Force Common Admission Test",
    intro: "Develop the knowledge, reasoning and aptitude required for Indian Air Force officer-entry examinations.",
    description: "Structured preparation for Indian Air Force officer-entry examinations.",
    focus_areas: ["English", "General Awareness", "Numerical Ability", "Reasoning and Military Aptitude"],
    services: ["Flying", "Ground Duty"],
    services_label: "Applicable branches",
    banner_path: null,
    status: "coming_soon",
    launch_date: null,
    enabled_modules: [],
    source_references: null,
    verified_on: null,
    sort_order: 3,
  },
  {
    id: "default-cgcat",
    slug: "cgcat",
    abbreviation: "CGCAT",
    full_name: "Coast Guard Common Admission Test",
    intro:
      "Prepare for applicable Indian Coast Guard officer-entry written examinations through structured, branch-specific learning resources.",
    description: "Structured preparation for applicable Indian Coast Guard officer-entry examinations.",
    focus_areas: ["English", "General Knowledge", "Mathematics", "Reasoning", "Applicable Professional Knowledge"],
    services: ["Indian Coast Guard"],
    services_label: "Applicable service",
    banner_path: null,
    status: "coming_soon",
    launch_date: null,
    enabled_modules: [],
    source_references: null,
    verified_on: null,
    sort_order: 4,
  },
];

// ---------------------------------------------------------------------------
// Visibility and presentation rules
// ---------------------------------------------------------------------------

/** Listed on the landing page, homepage and navigation (not Disabled). */
export function publicExaminations(rows: Examination[]): Examination[] {
  return sortExaminations(rows.filter((r) => r.status !== "disabled"));
}

export function sortExaminations<T extends Pick<Examination, "sort_order" | "created_at">>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => a.sort_order - b.sort_order || (a.created_at ?? "").localeCompare(b.created_at ?? ""),
  );
}

export function isComingSoon(exam: Pick<Examination, "status">) {
  return exam.status === "coming_soon";
}

export function isActive(exam: Pick<Examination, "status">) {
  return exam.status === "active";
}

/** Student-facing resource button label for the current status. */
export function resourceCtaLabel(exam: Pick<Examination, "status">) {
  return exam.status === "active" ? "Start preparation" : "Coming Soon";
}

/** Only an approved, admin-set date is ever shown — never a guessed one. */
export function launchLabel(launch_date: string | null | undefined) {
  if (!launch_date || !/^\d{4}-\d{2}-\d{2}$/.test(launch_date)) return null;
  const date = new Date(`${launch_date}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

/** Storage paths (`exams/…`) or repository images (`/exams/…`). */
export function safeBannerPath(path: string | null | undefined) {
  if (!path) return null;
  const clean = path.trim();
  if (clean.includes("..") || clean.includes("//")) return null;
  if (!/^\/?exams\/[A-Za-z0-9._/-]+$/.test(clean)) return null;
  return clean;
}

/**
 * Default banner photographs committed under `public/exams/` (one per
 * examination). Used when an administrator has not uploaded a banner for the
 * examination in /admin/exams. Uploaded banners always win.
 */
export const DEFAULT_BANNERS: Record<string, string> = {
  nda: "/exams/nda.webp", // NDA Salaria Square, Khadakwasla
  cdse: "/exams/cdse.webp", // Indian Military Academy, Dehradun
  afcat: "/exams/afcat.webp", // Air Force Academy, Dundigal
  cgcat: "/exams/cgcat.webp", // Passing-out parade
};

/** Banner for an examination: admin-uploaded banner first, else the default photograph. */
export function examBanner(exam: Pick<Examination, "slug" | "banner_path">) {
  return bannerUrl(exam.banner_path) ?? DEFAULT_BANNERS[exam.slug] ?? null;
}

/** Alt text for an examination banner. */
export function bannerAlt(exam: Pick<Examination, "slug" | "abbreviation">) {
  const where: Record<string, string> = {
    nda: "Salaria Square at the National Defence Academy, Khadakwasla",
    cdse: "The Indian Military Academy, Dehradun, at night",
    afcat: "The Air Force Academy, Dundigal",
    cgcat: "A cadets' passing-out parade on a parade ground",
  };
  return `${exam.abbreviation} written examination — ${where[exam.slug] ?? "defence academy"}`;
}

export function bannerUrl(path: string | null | undefined) {
  const clean = safeBannerPath(path);
  if (!clean) return null;
  if (clean.startsWith("/")) return clean;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${EXAM_BUCKET}/${clean}`;
}

// ---------------------------------------------------------------------------
// Admin form parsing (shared by server actions and unit tests)
// ---------------------------------------------------------------------------

export type FieldBag = Record<string, string | string[] | undefined>;
export type ParseResult<T> = { ok: true; values: T } | { ok: false; error: string };

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function text(bag: FieldBag, key: string, max: number) {
  return one(bag[key]).replace(/\r\n/g, "\n").trim().slice(0, max);
}

function optionalText(bag: FieldBag, key: string, max: number) {
  return text(bag, key, max) || null;
}

function list(value: string, limit: number) {
  return Array.from(
    new Set(
      value
        .split(/\r?\n|,|;/)
        .map((v) => v.trim())
        .filter(Boolean)
        .map((v) => v.slice(0, 80)),
    ),
  ).slice(0, limit);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export type ExamValues = {
  abbreviation: string;
  full_name: string;
  intro: string;
  description: string | null;
  focus_areas: string[];
  services: string[];
  services_label: string;
  banner_path: string | null;
  launch_date: string | null;
  source_references: string | null;
  verified_on: string | null;
  enabled_modules: string[];
};

export function parseExamForm(bag: FieldBag): ParseResult<ExamValues> {
  const abbreviation = text(bag, "abbreviation", 12).toUpperCase();
  const full_name = text(bag, "fullName", 120);
  const intro = text(bag, "intro", 400);
  if (abbreviation.length < 2) return { ok: false, error: "Examination abbreviation is required." };
  if (full_name.length < 4) return { ok: false, error: "Full examination name is required." };
  if (intro.length < 10) return { ok: false, error: "Short introduction is required (at least 10 characters)." };

  const launch = text(bag, "launchDate", 10);
  if (launch && !ISO_DATE.test(launch)) return { ok: false, error: "Launch date must be a valid date." };
  const verified = text(bag, "verifiedOn", 10);
  if (verified && !ISO_DATE.test(verified)) return { ok: false, error: "Verification date must be a valid date." };

  const rawModules = bag.enabledModules;
  const enabled = Array.isArray(rawModules) ? rawModules : list(rawModules ?? "", 40);

  return {
    ok: true,
    values: {
      abbreviation,
      full_name,
      intro,
      description: optionalText(bag, "description", 1500),
      focus_areas: list(text(bag, "focusAreas", 800), 12),
      services: list(text(bag, "services", 400), 12),
      services_label: optionalText(bag, "servicesLabel", 40) ?? "Applicable services",
      banner_path: safeBannerPath(text(bag, "bannerPath", 300)),
      launch_date: launch || null,
      source_references: optionalText(bag, "sourceReferences", 1500),
      verified_on: verified || null,
      enabled_modules: cleanModuleIds(enabled),
    },
  };
}

export function parseStatus(value: unknown): ExamStatus | null {
  return isExamStatus(value) ? value : null;
}
