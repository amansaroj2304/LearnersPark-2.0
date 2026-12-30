/**
 * Homepage hero carousel domain.
 *
 * Pure helpers only (no React, no Supabase) so they can be unit tested.
 * The first slide of the homepage is always the existing structured hero
 * (headline, CTAs); banner slides are managed in Admin → Homepage carousel.
 */

export const HERO_BUCKET = "site-assets";
export const MAX_HERO_SLIDES = 10;
export const HERO_DESKTOP = { w: 1920, h: 900 };
export const HERO_MOBILE = { w: 1080, h: 1350 };
export const HERO_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type HeroTransition = "fade" | "slide";

export type HeroSettings = {
  autoplay: boolean;
  interval_ms: number;
  transition: HeroTransition;
};

export type HeroSlide = {
  id: string;
  eyebrow: string | null;
  heading: string;
  subtitle: string | null;
  image_path: string;
  mobile_image_path: string | null;
  alt_text: string;
  link_href: string | null;
  link_label: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

export const SLIDE_COLUMNS =
  "id,eyebrow,heading,subtitle,image_path,mobile_image_path,alt_text,link_href,link_label,is_active,sort_order,created_at";

export const DEFAULT_SETTINGS: HeroSettings = { autoplay: true, interval_ms: 5000, transition: "fade" };

/** Only same-site paths are allowed as CTA destinations, so a typo can never link off-site. */
export const VERIFIED_HERO_LINKS = [
  { href: "/#mentors", label: "Meet our mentors" },
  { href: "/#results", label: "See results" },
  { href: "/csss", label: "CSSS Test Free" },
  { href: "/opam", label: "OPAM Test Free" },
] as const;

export function isVerifiedHref(href: string | null | undefined) {
  if (!href) return false;
  return VERIFIED_HERO_LINKS.some((l) => l.href === href);
}

export function publicSlides<T extends Pick<HeroSlide, "is_active">>(rows: T[]): T[] {
  return rows.filter((r) => r.is_active);
}

export function inSlideOrder<T extends Pick<HeroSlide, "sort_order" | "created_at">>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
}

/**
 * Storage paths (`hero/…`) or images committed under `public/hero/…`.
 * Anything else is ignored so a bad value can never point elsewhere.
 */
export function safeHeroPath(path: string | null | undefined) {
  if (!path) return null;
  const clean = path.trim();
  if (clean.includes("..") || clean.includes("//")) return null;
  if (!/^\/?hero\/[A-Za-z0-9._/-]+$/.test(clean)) return null;
  return clean;
}

export function heroImageUrl(path: string | null | undefined) {
  const clean = safeHeroPath(path);
  if (!clean) return null;
  if (clean.startsWith("/")) return clean;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${HERO_BUCKET}/${clean}`;
}

/** Settings row -> sanitised settings; anything out of range falls back to the default. */
export function normaliseSettings(row: Partial<HeroSettings> | null | undefined): HeroSettings {
  if (!row) return DEFAULT_SETTINGS;
  const ms = Number(row.interval_ms);
  return {
    autoplay: row.autoplay !== false,
    interval_ms: Number.isFinite(ms) && ms >= 3000 && ms <= 15000 ? Math.round(ms / 500) * 500 : DEFAULT_SETTINGS.interval_ms,
    transition: row.transition === "slide" ? "slide" : "fade",
  };
}

export type ParseResult<T> = { ok: true; values: T } | { ok: false; error: string };
export type FieldBag = Record<string, string | undefined>;

function text(bag: FieldBag, key: string, max: number) {
  return (bag[key] ?? "").trim().slice(0, max);
}

const check = (bag: FieldBag, key: string) => bag[key] === "on" || bag[key] === "true" || bag[key] === "1";

export function parseHeroSettingsForm(bag: FieldBag): ParseResult<HeroSettings> {
  const seconds = Number(text(bag, "intervalSeconds", 2) || "5");
  if (!Number.isFinite(seconds) || seconds < 3 || seconds > 15) {
    return { ok: false, error: "Slide interval must be between 3 and 15 seconds." };
  }
  const transition = text(bag, "transition", 10) === "slide" ? "slide" : "fade";
  return { ok: true, values: { autoplay: check(bag, "autoplay"), interval_ms: Math.round(seconds) * 1000, transition } };
}

export type HeroSlideValues = Omit<HeroSlide, "id" | "created_at">;

export function parseHeroSlideForm(bag: FieldBag): ParseResult<HeroSlideValues> {
  const heading = text(bag, "heading", 120);
  if (heading.length < 2) return { ok: false, error: "Slide heading is required." };
  const image_path = safeHeroPath(text(bag, "imagePath", 300));
  if (!image_path) return { ok: false, error: "Upload a banner image for this slide." };
  const mobile = text(bag, "mobileImagePath", 300);
  const mobile_image_path = mobile ? safeHeroPath(mobile) : null;
  if (mobile && !mobile_image_path) return { ok: false, error: "The mobile image is invalid." };

  const href = text(bag, "linkHref", 40);
  if (href && !isVerifiedHref(href)) return { ok: false, error: "Choose a verified destination for the slide button." };

  return {
    ok: true,
    values: {
      eyebrow: text(bag, "eyebrow", 40) || null,
      heading,
      subtitle: text(bag, "subtitle", 200) || null,
      image_path,
      mobile_image_path,
      alt_text: text(bag, "altText", 200) || heading,
      link_href: href || null,
      link_label: href ? VERIFIED_HERO_LINKS.find((l) => l.href === href)!.label : null,
      is_active: check(bag, "isActive"),
      sort_order: 0,
    },
  };
}
