/**
 * Homepage showcase domain: Results & Success Stories and Meet Our Mentors.
 *
 * Pure helpers only (no React, no Supabase) so they can be unit tested with
 * `npm test`. Database access lives in `./queries`, admin mutations in
 * `./admin`.
 */

export const SHOWCASE_BUCKET = "site-assets";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const MAX_STORIES = 24;
export const MAX_MENTORS = 24;

export type SuccessStory = {
  id: string;
  full_name: string;
  achievement: string;
  exam: string | null;
  entry: string | null;
  academy: string | null;
  selection_year: number | null;
  batch: string | null;
  testimonial: string | null;
  photo_path: string | null;
  video_url: string | null;
  consent_obtained: boolean;
  is_published: boolean;
  is_sample: boolean;
  sort_order: number;
  created_at: string;
};

export type ShowcaseMentor = {
  id: string;
  slug: string;
  full_name: string;
  designation: string | null;
  qualifications: string[];
  background: string | null;
  expertise: string[];
  intro: string | null;
  photo_path: string | null;
  ssb_photo_path: string | null;
  ssb_photo_caption: string | null;
  linkedin_url: string | null;
  instagram_url: string | null;
  website_url: string | null;
  is_published: boolean;
  is_sample: boolean;
  is_guest: boolean;
  sort_order: number;
  created_at: string;
};

export const STORY_COLUMNS =
  "id,full_name,achievement,exam,entry,academy,selection_year,batch,testimonial,photo_path,video_url,consent_obtained,is_published,is_sample,sort_order,created_at";

export const MENTOR_COLUMNS =
  "id,slug,full_name,designation,qualifications,background,expertise,intro,photo_path,ssb_photo_path,ssb_photo_caption,linkedin_url,instagram_url,website_url,is_published,is_sample,is_guest,sort_order,created_at";

/**
 * What the homepage may show. RLS already hides unpublished or non-consented
 * rows from anonymous visitors; this is the second line of defence so a
 * misconfigured policy can never leak a draft or a sample.
 */
export function publicStories<T extends Pick<SuccessStory, "is_published" | "is_sample" | "consent_obtained">>(
  rows: T[],
): T[] {
  return rows.filter((r) => r.is_published && r.consent_obtained && !r.is_sample);
}

export function publicMentors<T extends Pick<ShowcaseMentor, "is_published" | "is_sample">>(rows: T[]): T[] {
  return rows.filter((r) => r.is_published && !r.is_sample);
}

/** Admin-console list: samples last, then homepage order. */
export function inAdminOrder<T extends Pick<SuccessStory, "is_sample" | "sort_order" | "created_at">>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    if (a.is_sample !== b.is_sample) return a.is_sample ? 1 : -1;
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.created_at.localeCompare(b.created_at);
  });
}

export function initials(name: string) {
  const parts = name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "LP";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** "NDA · NDA entry · 2026" — only the parts that exist. */
export function storyMeta(story: Pick<SuccessStory, "exam" | "entry" | "selection_year" | "batch">) {
  return [story.exam, story.entry, story.selection_year ? String(story.selection_year) : story.batch].filter(
    (v): v is string => Boolean(v && String(v).trim()),
  );
}

export type PhotoCheck = { ok: true } | { ok: false; message: string };

export function checkPhoto(file: { type: string; size: number }): PhotoCheck {
  if (!(PHOTO_MIME_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: "Use a JPG, PNG, WebP or AVIF image." };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { ok: false, message: "The photo must be 5 MB or smaller." };
  }
  if (file.size === 0) {
    return { ok: false, message: "The photo is empty." };
  }
  return { ok: true };
}

/**
 * Storage paths (`mentors/…`, `results/…`, `exams/…`) or images committed under
 * `public/mentors/…` / `public/results/…` / `public/exams/…`. Anything else is ignored.
 */
export function safePhotoPath(path: string | null | undefined) {
  if (!path) return null;
  const clean = path.trim();
  if (clean.includes("..") || clean.includes("//")) return null;
  if (!/^\/?(results|mentors|exams|hero)\/[A-Za-z0-9._/-]+$/.test(clean)) return null;
  return clean;
}

export function photoUrl(path: string | null | undefined) {
  const clean = safePhotoPath(path);
  if (!clean) return null;
  if (clean.startsWith("/")) return clean; // served from /public
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${SHOWCASE_BUCKET}/${clean}`;
}

export function linesToList(value: string) {
  return value
    .split(/\r?\n|,|;/)
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 12);
}

// ---------------------------------------------------------------------------
// Form parsing (shared by the admin server actions and the unit tests)
// ---------------------------------------------------------------------------

export type FieldBag = Record<string, string | undefined>;

export type ParseResult<T> = { ok: true; values: T } | { ok: false; error: string };

function text(bag: FieldBag, key: string, max: number) {
  return (bag[key] ?? "").replace(/\s+\n/g, "\n").trim().slice(0, max);
}

function optionalText(bag: FieldBag, key: string, max: number) {
  return text(bag, key, max) || null;
}

function url(bag: FieldBag, key: string): { ok: true; value: string | null } | { ok: false } {
  const raw = text(bag, key, 300);
  if (!raw) return { ok: true, value: null };
  if (!/^https:\/\/[^\s]+$/i.test(raw)) return { ok: false };
  return { ok: true, value: raw };
}

const check = (bag: FieldBag, key: string) => bag[key] === "on" || bag[key] === "true" || bag[key] === "1";

export type StoryValues = {
  full_name: string;
  achievement: string;
  exam: string | null;
  entry: string | null;
  academy: string | null;
  selection_year: number | null;
  batch: string | null;
  testimonial: string | null;
  photo_path: string | null;
  video_url: string | null;
  consent_obtained: boolean;
  is_published: boolean;
};

export function parseStoryForm(bag: FieldBag): ParseResult<StoryValues> {
  const full_name = text(bag, "fullName", 80);
  const achievement = text(bag, "achievement", 160);
  if (full_name.length < 2) return { ok: false, error: "Candidate name is required." };
  if (achievement.length < 2) return { ok: false, error: "Selection achievement is required." };

  const yearRaw = text(bag, "selectionYear", 4);
  let selection_year: number | null = null;
  if (yearRaw) {
    const y = Number(yearRaw);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) return { ok: false, error: "Selection year must be a four-digit year." };
    selection_year = y;
  }

  const video = url(bag, "videoUrl");
  if (!video.ok) return { ok: false, error: "Video testimonial link must start with https://." };

  const photo = safePhotoPath(text(bag, "photoPath", 300));

  return {
    ok: true,
    values: {
      full_name,
      achievement,
      exam: optionalText(bag, "exam", 40),
      entry: optionalText(bag, "entry", 80),
      academy: optionalText(bag, "academy", 120),
      selection_year,
      batch: optionalText(bag, "batch", 60),
      testimonial: optionalText(bag, "testimonial", 1200),
      photo_path: photo,
      video_url: video.value,
      consent_obtained: check(bag, "consentObtained"),
      is_published: check(bag, "isPublished"),
    },
  };
}

export type MentorValues = {
  slug: string;
  full_name: string;
  designation: string | null;
  qualifications: string[];
  background: string | null;
  expertise: string[];
  intro: string | null;
  photo_path: string | null;
  ssb_photo_path: string | null;
  ssb_photo_caption: string | null;
  linkedin_url: string | null;
  instagram_url: string | null;
  website_url: string | null;
  is_published: boolean;
  is_guest: boolean;
};

export function parseMentorForm(bag: FieldBag): ParseResult<MentorValues> {
  const full_name = text(bag, "fullName", 80);
  if (full_name.length < 2) return { ok: false, error: "Mentor name is required." };

  const slugSource = text(bag, "slug", 60) || full_name;
  const slug = slugify(slugSource);
  if (slug.length < 2) return { ok: false, error: "Profile URL slug is invalid." };

  const linkedin = url(bag, "linkedinUrl");
  const instagram = url(bag, "instagramUrl");
  const website = url(bag, "websiteUrl");
  if (!linkedin.ok || !instagram.ok || !website.ok) {
    return { ok: false, error: "Profile links must start with https://." };
  }

  return {
    ok: true,
    values: {
      slug,
      full_name,
      designation: optionalText(bag, "designation", 80),
      qualifications: linesToList(text(bag, "qualifications", 400)),
      background: optionalText(bag, "background", 1500),
      expertise: linesToList(text(bag, "expertise", 400)),
      intro: optionalText(bag, "intro", 800),
      photo_path: safePhotoPath(text(bag, "photoPath", 300)),
      ssb_photo_path: safePhotoPath(text(bag, "ssbPhotoPath", 300)),
      ssb_photo_caption: optionalText(bag, "ssbPhotoCaption", 200),
      linkedin_url: linkedin.value,
      instagram_url: instagram.value,
      website_url: website.value,
      is_published: check(bag, "isPublished"),
      is_guest: check(bag, "isGuest"),
    },
  };
}

/** The homepage never shows a story that is missing consent, even if published is ticked. */
export function publishStateLabel(row: Pick<SuccessStory, "is_published" | "is_sample" | "consent_obtained">) {
  if (row.is_sample) return "Sample · admin preview";
  if (row.is_published && row.consent_obtained) return "Live";
  if (row.is_published && !row.consent_obtained) return "Hidden · consent missing";
  return "Draft";
}
