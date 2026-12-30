import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SETTINGS,
  heroImageUrl,
  inSlideOrder,
  isVerifiedHref,
  normaliseSettings,
  parseHeroSettingsForm,
  parseHeroSlideForm,
  publicSlides,
  safeHeroPath,
} from "../src/lib/hero/types";
import { BUILTIN_HERO_SLIDES } from "../src/lib/hero/builtin";

test("safeHeroPath accepts storage and public paths only", () => {
  assert.equal(safeHeroPath("hero/123.webp"), "hero/123.webp");
  assert.equal(safeHeroPath("/hero/vice-admiral-ms-pawar.webp"), "/hero/vice-admiral-ms-pawar.webp");
  assert.equal(safeHeroPath("../etc/passwd"), null);
  assert.equal(safeHeroPath("mentors/x.webp"), null);
  assert.equal(safeHeroPath("https://evil.example/x.webp"), null);
});

test("heroImageUrl resolves storage paths and keeps local ones", () => {
  assert.equal(heroImageUrl("/hero/a.webp"), "/hero/a.webp");
  const prev = process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  assert.equal(heroImageUrl("hero/a.webp"), "https://x.supabase.co/storage/v1/object/public/site-assets/hero/a.webp");
  if (prev === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = prev;
});

test("normaliseSettings clamps bad values", () => {
  assert.deepEqual(normaliseSettings(null), DEFAULT_SETTINGS);
  assert.equal(normaliseSettings({ interval_ms: 100 }).interval_ms, 5000);
  assert.equal(normaliseSettings({ interval_ms: 999999 }).interval_ms, 5000);
  assert.equal(normaliseSettings({ interval_ms: 7200 }).interval_ms, 7000);
  assert.equal(normaliseSettings({ transition: "slide" }).transition, "slide");
  assert.equal(normaliseSettings({ transition: "bogus" as never }).transition, "fade");
});

test("parseHeroSettingsForm validates interval", () => {
  assert.deepEqual(parseHeroSettingsForm({ intervalSeconds: "6", transition: "slide", autoplay: "on" }), {
    ok: true,
    values: { autoplay: true, interval_ms: 6000, transition: "slide" },
  });
  assert.equal(parseHeroSettingsForm({ intervalSeconds: "1" }).ok, false);
  assert.equal(parseHeroSettingsForm({ intervalSeconds: "30" }).ok, false);
  assert.deepEqual(parseHeroSettingsForm({ intervalSeconds: "" }).ok && parseHeroSettingsForm({}), {
    ok: true,
    values: { autoplay: false, interval_ms: 5000, transition: "fade" },
  });
});

test("parseHeroSlideForm requires heading, image and a verified link", () => {
  const base = { heading: "Our results", imagePath: "hero/x.webp", linkHref: "/#results", isActive: "on" };
  const ok = parseHeroSlideForm(base);
  assert.ok(ok.ok && ok.values.link_label === "See results" && ok.values.alt_text === "Our results" && ok.values.is_active);
  assert.equal(parseHeroSlideForm({ ...base, heading: "" }).ok, false);
  assert.equal(parseHeroSlideForm({ ...base, imagePath: "" }).ok, false);
  assert.equal(parseHeroSlideForm({ ...base, linkHref: "https://elsewhere.example" }).ok, false);
  assert.ok(isVerifiedHref("/#mentors"));
  assert.equal(isVerifiedHref("javascript:alert(1)"), false);
});

test("built-in slides are four unique, active slides in order", () => {
  assert.equal(BUILTIN_HERO_SLIDES.length, 4);
  assert.equal(new Set(BUILTIN_HERO_SLIDES.map((s) => s.image_path)).size, 4);
  const ordered = inSlideOrder([...BUILTIN_HERO_SLIDES].reverse());
  assert.equal(ordered[0]?.id, "builtin-results-recommended");
  assert.equal(publicSlides([...BUILTIN_HERO_SLIDES, { ...BUILTIN_HERO_SLIDES[0]!, id: "x", is_active: false }]).length, 4);
});
