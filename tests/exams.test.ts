import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_EXAMINATIONS,
  bannerUrl,
  cleanModuleIds,
  launchLabel,
  moduleLabel,
  parseExamForm,
  parseStatus,
  publicExaminations,
  resourceCtaLabel,
  safeBannerPath,
  sortExaminations,
  type Examination,
} from "../src/lib/exams/types";
import { canOpenResources, canViewExamPage, examAccess, isResourcePath } from "../src/lib/exams/access";

const exam = (status: Examination["status"]): Examination => ({ ...DEFAULT_EXAMINATIONS[0], status });

test("release configuration: all four examinations start as COMING SOON", () => {
  assert.deepEqual(
    DEFAULT_EXAMINATIONS.map((e) => [e.abbreviation, e.status]),
    [
      ["NDA", "coming_soon"],
      ["CDSE", "coming_soon"],
      ["AFCAT", "coming_soon"],
      ["CGCAT", "coming_soon"],
    ],
  );
});

test("examinations carry the required card content and no fabricated numbers", () => {
  for (const e of DEFAULT_EXAMINATIONS) {
    assert.ok(e.full_name.length > 4);
    assert.ok(e.intro.length > 20);
    assert.ok(e.focus_areas.length > 0);
    assert.ok(e.services.length > 0);
    assert.equal(e.launch_date, null);
    assert.deepEqual(e.enabled_modules, []);
    // No test counts, scores or progress fields exist on the model at all.
    assert.ok(!Object.keys(e).some((k) => /count|score|progress|questions/i.test(k)));
  }
  assert.deepEqual(DEFAULT_EXAMINATIONS[2].focus_areas, [
    "English",
    "General Awareness",
    "Numerical Ability",
    "Reasoning and Military Aptitude",
  ]);
  assert.deepEqual(DEFAULT_EXAMINATIONS[1].services, ["IMA", "INA", "AFA", "OTA"]);
});

test("public list hides Disabled and keeps display order", () => {
  const rows = [
    { ...exam("active"), slug: "b", sort_order: 2 },
    { ...exam("disabled"), slug: "x", sort_order: 1 },
    { ...exam("coming_soon"), slug: "a", sort_order: 0 },
  ];
  assert.deepEqual(publicExaminations(rows).map((r) => r.slug), ["a", "b"]);
  assert.deepEqual(sortExaminations(rows).map((r) => r.slug), ["a", "x", "b"]);
});

test("access guard: resources open only for Active examinations", () => {
  assert.equal(canOpenResources(examAccess(exam("coming_soon"))), false);
  assert.equal(canOpenResources(examAccess(exam("disabled"))), false);
  assert.equal(canOpenResources(examAccess(exam("active"))), true);

  // Students can still see the Coming Soon page; Disabled looks like 404.
  assert.equal(canViewExamPage(examAccess(exam("coming_soon"))), true);
  assert.equal(examAccess(exam("coming_soon")).kind, "coming_soon");
  assert.equal(canViewExamPage(examAccess(exam("disabled"))), false);
  assert.equal(canViewExamPage(examAccess(null)), false);

  // Admins may preview Coming Soon, never Disabled.
  assert.equal(examAccess(exam("coming_soon"), { isAdmin: true }).kind, "admin_preview");
  assert.equal(canOpenResources(examAccess(exam("coming_soon"), { isAdmin: true })), false);
  assert.equal(canViewExamPage(examAccess(exam("disabled"), { isAdmin: true })), false);
});

test("resource path detection for future routes", () => {
  assert.equal(isResourcePath("nda", "/written-examination/nda"), false);
  assert.equal(isResourcePath("nda", "/written-examination/nda/"), false);
  assert.equal(isResourcePath("nda", "/written-examination/nda/notes/1"), true);
  assert.equal(isResourcePath("nda", "/written-examination/cdse/notes"), false);
});

test("card CTA label follows status", () => {
  assert.equal(resourceCtaLabel(exam("coming_soon")), "Coming Soon");
  assert.equal(resourceCtaLabel(exam("active")), "Start preparation");
});

test("launch date is only shown when configured and valid", () => {
  assert.equal(launchLabel(null), null);
  assert.equal(launchLabel("soon"), null);
  assert.equal(launchLabel("2027-13-40"), null);
  assert.match(launchLabel("2027-01-15") ?? "", /2027/);
});

test("banner paths stay inside the exams folder", () => {
  assert.equal(safeBannerPath("exams/nda-banner.webp"), "exams/nda-banner.webp");
  assert.equal(safeBannerPath("/exams/nda.svg"), "/exams/nda.svg");
  assert.equal(safeBannerPath("mentors/x.png"), null);
  assert.equal(safeBannerPath("exams/../secret.png"), null);
  assert.equal(bannerUrl(null), null);
  assert.equal(bannerUrl("/exams/nda.svg"), "/exams/nda.svg");
});

test("modules are validated against the registry", () => {
  assert.deepEqual(cleanModuleIds(["mock_tests", "bogus", "mock_tests", "notes"]), ["mock_tests", "notes"]);
  assert.equal(moduleLabel("mock_tests"), "Full-length Mock Tests");
});

test("admin form parsing validates required fields, dates and lists", () => {
  const base = {
    abbreviation: " nda ",
    fullName: "National Defence Academy Examination",
    intro: "Build your foundation for the NDA written examination.",
    focusAreas: "Mathematics\nEnglish, General Knowledge",
    services: "Army • Navy",
    launchDate: "",
  };
  const ok = parseExamForm(base);
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(ok.values.abbreviation, "NDA");
    assert.deepEqual(ok.values.focus_areas, ["Mathematics", "English", "General Knowledge"]);
    assert.deepEqual(ok.values.services, ["Army • Navy"]);
    assert.equal(ok.values.launch_date, null);
    assert.equal(ok.values.services_label, "Applicable services");
  }

  assert.equal(parseExamForm({ ...base, fullName: "" }).ok, false);
  assert.equal(parseExamForm({ ...base, intro: "short" }).ok, false);
  assert.equal(parseExamForm({ ...base, launchDate: "15/01/2027" }).ok, false);
  assert.equal(parseExamForm({ ...base, bannerPath: "results/x.png" }).ok, true);

  const withModules = parseExamForm({ ...base, enabledModules: ["notes", "unknown"] });
  assert.ok(withModules.ok && withModules.values.enabled_modules.length === 1);
});

test("status parsing only accepts the three supported statuses", () => {
  assert.equal(parseStatus("active"), "active");
  assert.equal(parseStatus("published"), null);
  assert.equal(parseStatus(undefined), null);
});

test("proxy slug list stays in sync with the built-in examinations", async () => {
  const { EXAM_SLUGS } = await import("../src/lib/exams/slugs");
  assert.deepEqual([...EXAM_SLUGS], DEFAULT_EXAMINATIONS.map((e) => e.slug));
});

test("each examination has a default banner that an admin upload overrides", async () => {
  const { DEFAULT_BANNERS, examBanner } = await import("../src/lib/exams/types");
  for (const e of DEFAULT_EXAMINATIONS) {
    assert.equal(examBanner({ slug: e.slug, banner_path: null }), DEFAULT_BANNERS[e.slug]);
    assert.match(DEFAULT_BANNERS[e.slug], /^\/exams\/[a-z]+\.webp$/);
  }
  // An uploaded banner (storage path) wins when the Supabase URL is configured.
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  assert.equal(examBanner({ slug: "nda", banner_path: "exams/custom.webp" }), "https://example.supabase.co/storage/v1/object/public/site-assets/exams/custom.webp");
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  assert.equal(examBanner({ slug: "nda", banner_path: "../x.webp" }), "/exams/nda.webp");
});
