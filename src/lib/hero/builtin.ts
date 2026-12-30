import { DEFAULT_SETTINGS, type HeroSettings, type HeroSlide } from "./types";

/**
 * Built-in banner slides, shown ONLY while the `hero_carousel_slides` table
 * does not exist (0012 not yet applied). Once the table exists the database
 * is the single source of truth. Photos supplied and approved by the school.
 */
const base = { mobile_image_path: null, created_at: "2026-12-30T00:00:00Z", is_active: true } as const;

export const BUILTIN_HERO_SLIDES: HeroSlide[] = [
  {
    ...base,
    id: "builtin-results-recommended",
    eyebrow: "Results & Success Stories",
    heading: "Recommended at the Services Selection Board",
    subtitle: "Aspirants who earned their SSB recommendations with steady preparation and discipline.",
    image_path: "/hero/results-recommended.webp",
    alt_text: "Three aspirants in SSB dress standing at the Services Selection Board",
    link_href: "/#results",
    link_label: "See results",
    sort_order: 0,
  },
  {
    ...base,
    id: "builtin-vice-admiral-ms-pawar",
    eyebrow: "Distinguished guest · Indian Navy",
    heading: "Vice Admiral M. S. Pawar, PVSM, AVSM, VSM (Retd.)",
    subtitle: "Former Deputy Chief of the Naval Staff, who met and inspired our aspirants.",
    image_path: "/hero/vice-admiral-ms-pawar.webp",
    alt_text: "Vice Admiral M. S. Pawar with an aspirant from Learners Park",
    link_href: "/#mentors",
    link_label: "Meet our mentors",
    sort_order: 1,
  },
  {
    ...base,
    id: "builtin-lt-gen-dyushant-singh",
    eyebrow: "Distinguished guest · Indian Army",
    heading: "Lt Gen Dushyant Singh, PVSM, AVSM (Retd.)",
    subtitle: "Maratha Light Infantry veteran and Director General of CLAWS, who met our aspirants.",
    image_path: "/hero/lt-gen-dyushant-singh.webp",
    alt_text: "Lt Gen Dushyant Singh addressing aspirants at Learners Park",
    link_href: "/#mentors",
    link_label: "Meet our mentors",
    sort_order: 2,
  },
  {
    ...base,
    id: "builtin-air-vice-marshal-anil-golani",
    eyebrow: "Distinguished guest · Indian Air Force",
    heading: "Air Vice Marshal Anil Golani, VSM (Retd.)",
    subtitle: "Flying branch veteran and Director General of CAPSS, who met and inspired our aspirants.",
    image_path: "/hero/air-vice-marshal-anil-golani.webp",
    alt_text: "Air Vice Marshal Anil Golani with an aspirant from Learners Park",
    link_href: "/#mentors",
    link_label: "Meet our mentors",
    sort_order: 3,
  },
];

export const BUILTIN_HERO_SETTINGS: HeroSettings = DEFAULT_SETTINGS;

export function isMissingTable(error: { code?: string; message?: string } | null | undefined) {
  if (!error) return false;
  return error.code === "PGRST205" || error.code === "42P01" || /could not find the table|does not exist/i.test(error.message ?? "");
}
