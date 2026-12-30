import "server-only";
import { createClient } from "@/lib/supabase/server";
import { BUILTIN_HERO_SETTINGS, BUILTIN_HERO_SLIDES, isMissingTable } from "./builtin";
import { SLIDE_COLUMNS, inSlideOrder, normaliseSettings, publicSlides, type HeroSettings, type HeroSlide } from "./types";

export type HeroCarouselData = { settings: HeroSettings; slides: HeroSlide[] };

function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

function builtin(): HeroCarouselData {
  return { settings: BUILTIN_HERO_SETTINGS, slides: publicSlides(inSlideOrder(BUILTIN_HERO_SLIDES)) };
}

/** Active banner slides (after the structured hero) and autoplay settings. Never throws. */
export async function getHeroCarousel(): Promise<HeroCarouselData> {
  if (!isConfigured()) return builtin();
  try {
    const supabase = await createClient();
    const [slidesRes, settingsRes] = await Promise.all([
      supabase
        .from("hero_carousel_slides")
        .select(SLIDE_COLUMNS)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(10),
      supabase.from("hero_carousel_settings").select("autoplay,interval_ms,transition").eq("id", 1).maybeSingle(),
    ]);
    if (slidesRes.error) return isMissingTable(slidesRes.error) ? builtin() : { settings: BUILTIN_HERO_SETTINGS, slides: [] };
    return {
      settings: normaliseSettings((settingsRes.data as HeroSettings | null) ?? null),
      slides: publicSlides(inSlideOrder((slidesRes.data ?? []) as HeroSlide[])),
    };
  } catch {
    return builtin();
  }
}
