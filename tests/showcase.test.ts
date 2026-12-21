import test from "node:test";
import assert from "node:assert/strict";
import {
  checkPhoto,
  inAdminOrder,
  initials,
  linesToList,
  parseMentorForm,
  parseStoryForm,
  publicMentors,
  publicStories,
  publishStateLabel,
  safePhotoPath,
  slugify,
  storyMeta,
} from "../src/lib/showcase/types";

test("homepage never shows drafts, samples or stories without consent", () => {
  const rows = [
    { id: "a", is_published: true, is_sample: false, consent_obtained: true },
    { id: "b", is_published: false, is_sample: false, consent_obtained: true },
    { id: "c", is_published: true, is_sample: false, consent_obtained: false },
    { id: "d", is_published: true, is_sample: true, consent_obtained: true },
  ];
  assert.deepEqual(publicStories(rows).map((r) => r.id), ["a"]);
  assert.deepEqual(publicMentors(rows.map((r) => ({ id: r.id, is_published: r.is_published, is_sample: r.is_sample }))).map((r) => r.id), ["a", "c"]);
});

test("admin order keeps homepage order and puts samples last", () => {
  const rows = [
    { id: "s", is_sample: true, sort_order: 0, created_at: "2026-01-01" },
    { id: "b", is_sample: false, sort_order: 2, created_at: "2026-01-01" },
    { id: "a", is_sample: false, sort_order: 1, created_at: "2026-01-02" },
  ];
  assert.deepEqual(inAdminOrder(rows).map((r) => r.id), ["a", "b", "s"]);
});

test("slugify produces URL-safe mentor slugs", () => {
  assert.equal(slugify("  Capt. (Retd.) Ravi Kumar  "), "capt-retd-ravi-kumar");
  assert.equal(slugify("Mérite Sharma"), "merite-sharma");
  assert.equal(slugify("!!!"), "");
});

test("initials ignore bracketed placeholders", () => {
  assert.equal(initials("Sample Candidate (placeholder)"), "SC");
  assert.equal(initials("Ravi"), "R");
  assert.equal(initials("   "), "LP");
});

test("photo validation rejects non-images and oversized files", () => {
  assert.equal(checkPhoto({ type: "application/pdf", size: 100 }).ok, false);
  assert.equal(checkPhoto({ type: "image/png", size: 6 * 1024 * 1024 }).ok, false);
  assert.equal(checkPhoto({ type: "image/webp", size: 0 }).ok, false);
  assert.equal(checkPhoto({ type: "image/webp", size: 1024 }).ok, true);
});

test("safePhotoPath only accepts showcase folders", () => {
  assert.equal(safePhotoPath("results/123-abc.webp"), "results/123-abc.webp");
  assert.equal(safePhotoPath("mentors/x.png"), "mentors/x.png");
  assert.equal(safePhotoPath("results/../secret.webp"), null);
  assert.equal(safePhotoPath("other/x.webp"), null);
  assert.equal(safePhotoPath("https://evil.example/x.webp"), null);
});

test("story meta joins only the parts that exist", () => {
  assert.deepEqual(storyMeta({ exam: "NDA", entry: null, selection_year: 2026, batch: null }), ["NDA", "2026"]);
  assert.deepEqual(storyMeta({ exam: null, entry: null, selection_year: null, batch: "Batch 149" }), ["Batch 149"]);
});

test("parseStoryForm validates required fields, year, links and photo", () => {
  const good = parseStoryForm({
    fullName: "Asha Rao",
    achievement: "Recommended — Indian Navy",
    exam: "CDS",
    selectionYear: "2026",
    photoPath: "results/abc.webp",
    videoUrl: "https://youtu.be/x",
    consentObtained: "on",
    isPublished: "on",
  });
  assert.ok(good.ok);
  if (good.ok) {
    assert.equal(good.values.selection_year, 2026);
    assert.equal(good.values.photo_path, "results/abc.webp");
    assert.equal(good.values.consent_obtained, true);
    assert.equal(good.values.is_published, true);
  }

  assert.equal(parseStoryForm({ fullName: "A", achievement: "x" }).ok, false);
  assert.equal(parseStoryForm({ fullName: "Asha", achievement: "Recommended", selectionYear: "26" }).ok, false);
  assert.equal(parseStoryForm({ fullName: "Asha", achievement: "Recommended", videoUrl: "javascript:alert(1)" }).ok, false);
  const badPhoto = parseStoryForm({ fullName: "Asha", achievement: "Recommended", photoPath: "results/../x.webp" });
  assert.ok(badPhoto.ok && badPhoto.values.photo_path === null);
});

test("parseMentorForm generates a slug and splits expertise", () => {
  const result = parseMentorForm({
    fullName: "Ravi Kumar",
    expertise: "TAT\nPersonal interview, Group discussion",
    qualifications: "B.Tech; M.A. Psychology",
    isPublished: "on",
  });
  assert.ok(result.ok);
  if (result.ok) {
    assert.equal(result.values.slug, "ravi-kumar");
    assert.deepEqual(result.values.expertise, ["TAT", "Personal interview", "Group discussion"]);
    assert.deepEqual(result.values.qualifications, ["B.Tech", "M.A. Psychology"]);
    assert.equal(result.values.is_published, true);
  }
  assert.equal(parseMentorForm({ fullName: "Ravi", linkedinUrl: "http://x.com" }).ok, false);
  assert.deepEqual(linesToList(" a ; b , c "), ["a", "b", "c"]);
});

test("publish state label explains why a story is hidden", () => {
  assert.equal(publishStateLabel({ is_published: true, is_sample: false, consent_obtained: true }), "Live");
  assert.equal(publishStateLabel({ is_published: true, is_sample: false, consent_obtained: false }), "Hidden · consent missing");
  assert.equal(publishStateLabel({ is_published: true, is_sample: true, consent_obtained: true }), "Sample · admin preview");
});
