import "server-only";
import { createClient } from "@/lib/supabase/server";
import { BUILTIN_MENTORS, isMissingTable } from "./builtin";
import {
  MAX_MENTORS,
  MAX_STORIES,
  MENTOR_COLUMNS,
  STORY_COLUMNS,
  publicMentors,
  publicStories,
  type ShowcaseMentor,
  type SuccessStory,
} from "./types";

function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

function unconfiguredMentors() {
  return publicMentors(BUILTIN_MENTORS);
}

/** Published, consented, non-sample stories for the homepage. Never throws. */
export async function getPublicStories(): Promise<SuccessStory[]> {
  if (!isConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("success_stories")
      .select(STORY_COLUMNS)
      .eq("is_published", true)
      .eq("consent_obtained", true)
      .eq("is_sample", false)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(MAX_STORIES);
    if (error) return [];
    return publicStories((data ?? []) as SuccessStory[]);
  } catch {
    return [];
  }
}

/** Published, non-sample mentors for the homepage. Never throws. */
export async function getPublicMentors(): Promise<ShowcaseMentor[]> {
  if (!isConfigured()) return unconfiguredMentors();
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("showcase_mentors")
      .select(MENTOR_COLUMNS)
      .eq("is_published", true)
      .eq("is_sample", false)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(MAX_MENTORS);
    // Before 0009/0010 are applied, fall back to the built-in profiles.
    if (error) return isMissingTable(error) ? publicMentors(BUILTIN_MENTORS) : [];
    return publicMentors((data ?? []) as ShowcaseMentor[]);
  } catch {
    return unconfiguredMentors();
  }
}

export async function getPublicMentorBySlug(slug: string): Promise<ShowcaseMentor | null> {
  if (!isConfigured()) return unconfiguredMentors().find((m) => m.slug === slug) ?? null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("showcase_mentors")
      .select(MENTOR_COLUMNS)
      .eq("slug", slug)
      .eq("is_published", true)
      .eq("is_sample", false)
      .maybeSingle();
    if (error) {
      return isMissingTable(error) ? (publicMentors(BUILTIN_MENTORS).find((m) => m.slug === slug) ?? null) : null;
    }
    if (!data) return null;
    return data as ShowcaseMentor;
  } catch {
    return unconfiguredMentors().find((m) => m.slug === slug) ?? null;
  }
}
