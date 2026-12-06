/** Shared vocabulary for the mentorship programme. */

/** Payments are paused: every candidate gets full access without paying. */
export const MENTORSHIP_FREE_FOR_ALL = true;

export const CATEGORIES = [
  "foundation",
  "psychology",
  "gto",
  "interview",
  "personality",
  "final",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  foundation: "Foundation",
  psychology: "Psychology",
  gto: "GTO",
  interview: "Personal interview",
  personality: "Personality development",
  final: "Final preparation",
};

/** Assessment types that a mentor can evaluate in the evaluation centre. */
export const ASSESSMENTS = [
  { key: "tat", label: "TAT", category: "psychology" },
  { key: "wat", label: "WAT", category: "psychology" },
  { key: "srt", label: "SRT", category: "psychology" },
  { key: "sdt", label: "SDT / self-description", category: "psychology" },
  { key: "gd", label: "Group discussion", category: "gto" },
  { key: "gpe", label: "GPE", category: "gto" },
  { key: "lecturette", label: "Lecturette", category: "gto" },
  { key: "pi", label: "Personal interview", category: "interview" },
  { key: "mock", label: "Mock SSB", category: "final" },
] as const;

export type AssessmentKey = (typeof ASSESSMENTS)[number]["key"];

export const ASSESSMENT_LABEL: Record<string, string> = Object.fromEntries(
  ASSESSMENTS.map((a) => [a.key, a.label]),
);

/** Default assessment type suggested for an assignment category. */
export const DEFAULT_ASSESSMENT: Record<Category, AssessmentKey> = {
  foundation: "pi",
  psychology: "tat",
  gto: "lecturette",
  interview: "pi",
  personality: "pi",
  final: "mock",
};

export const ENTRY_TYPES = ["Graduate", "Technical graduate", "Serving personnel", "Other"] as const;
export const EXAMS = ["NDA", "CDS", "AFCAT", "TES", "NCC Special Entry", "Other"] as const;
export const MENTORSHIP_PREFS = [
  "Full mentorship",
  "Psychology focus",
  "GTO focus",
  "Interview focus",
] as const;

export const EXPERTISE_OPTIONS = [
  "Psychology",
  "GTO",
  "Personal interview",
  "Mock SSB",
  "Personality development",
] as const;

export const SCORE_LABELS: Record<number, string> = {
  1: "Needs work",
  2: "Developing",
  3: "Adequate",
  4: "Strong",
  5: "Excellent",
};

export const STATUS_TONE = {
  active: "green",
  approved: "green",
  completed: "green",
  evaluated: "green",
  present: "green",
  published: "green",
  paid: "green",
  pending: "amber",
  scheduled: "amber",
  submitted: "amber",
  returned: "amber",
  draft: "grey",
  ended: "grey",
  cancelled: "red",
  suspended: "red",
  expired: "red",
  failed: "red",
  absent: "red",
} as const;

export function titleCase(value: string) {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const IST_TIME_ZONE = "Asia/Kolkata";

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: IST_TIME_ZONE }).format(
    new Date(value),
  );
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: IST_TIME_ZONE,
  }).format(new Date(value));
}

/**
 * Convert a `datetime-local` field value (typed as IST by mentors and students)
 * into a UTC ISO string. Without the offset the server would treat "18:00"
 * as UTC and every session would show up 5.5 hours late.
 */
export function istInputToIso(value: string) {
  const withSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00` : value;
  return new Date(`${withSeconds}+05:30`).toISOString();
}

export function formatInr(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export function formatDay(value: string) {
  return new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(
    new Date(value),
  );
}
