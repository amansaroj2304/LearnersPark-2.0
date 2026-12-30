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

test("release configuration: NDA is active, the other three are COMING SOON", () => {
  assert.deepEqual(
    DEFAULT_EXAMINATIONS.map((e) => [e.abbreviation, e.status]),
    [
      ["NDA", "active"],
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
    assert.ok(Array.isArray(e.enabled_modules));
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

// ---------------------------------------------------------------------------
// NDA batches (lib/exams/batches.ts)
// ---------------------------------------------------------------------------
import {
  DEFAULT_BATCHES,
  batchDashboardPath,
  batchPath,
  canRegister,
  defaultBatches,
  enrolmentErrorMessage,
  formatBatchDate,
  isBatchFull,
  minDob,
  parseRegistration,
  registrationLabel,
  examEntryLabel,
  examEntryPath,
  seatsLeft,
  type BatchWithSeats,
} from "../src/lib/exams/batches";

const sierra = (patch: Partial<BatchWithSeats> = {}): BatchWithSeats => ({ ...DEFAULT_BATCHES[0], ...patch });

test("NDA ships with the open Sierra 20 batch", () => {
  const nda = defaultBatches("nda");
  assert.equal(nda.length, 1);
  assert.equal(nda[0].name, "Sierra 20");
  assert.equal(nda[0].slug, "sierra-20");
  assert.equal(nda[0].registration_status, "open");
  assert.equal(nda[0].capacity, null);
  assert.deepEqual(defaultBatches("cdse"), []);
});

test("seats and registration state", () => {
  assert.equal(seatsLeft({ capacity: null, registered: 5 }), null);
  assert.equal(seatsLeft({ capacity: 30, registered: 28 }), 2);
  assert.equal(seatsLeft({ capacity: 30, registered: 40 }), 0);
  assert.equal(isBatchFull(sierra({ capacity: 30, registered: 30 })), true);
  assert.equal(canRegister(sierra({ capacity: 30, registered: 29 })), true);
  assert.equal(canRegister(sierra({ capacity: 30, registered: 30 })), false);
  assert.equal(canRegister(sierra({ registration_status: "closed" })), false);
  assert.equal(canRegister(sierra()), true);
});

test("registration labels never invent seats", () => {
  assert.equal(registrationLabel(sierra()), "Registration open");
  assert.equal(registrationLabel(sierra({ capacity: 30, registered: 28 })), "Registration open · 2 seats left");
  assert.equal(registrationLabel(sierra({ capacity: 30, registered: 30 })), "Batch full");
  assert.equal(registrationLabel(sierra({ registration_status: "closed" })), "Registration closed");
});

test("batch URLs", () => {
  assert.equal(batchPath("nda", "sierra-20"), "/written-examination/nda/batches/sierra-20");
  assert.equal(batchDashboardPath("nda"), "/written-examination/nda/dashboard");
});

test("batch dates are optional and formatted in IST", () => {
  assert.equal(formatBatchDate(null), null);
  assert.equal(formatBatchDate(""), null);
  assert.equal(formatBatchDate("2026-13-45"), null);
  assert.match(formatBatchDate("2027-01-15")!, /2027/);
});

test("registration form validation", () => {
  const now = new Date("2026-12-30T00:00:00Z");
  const ok = parseRegistration(
    { fullName: "  Arjun Rao ", mobile: "9876543210", dateOfBirth: "2007-04-02", currentStatus: "Class 12" },
    now,
  );
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(ok.values.full_name, "Arjun Rao");
    assert.equal(ok.values.mobile, "9876543210");
    assert.equal(ok.values.date_of_birth, "2007-04-02");
  }
  assert.ok(!parseRegistration({ fullName: "Arjun Rao", mobile: "98765", currentStatus: "Class 12" }, now).ok);
  assert.ok(!parseRegistration({ fullName: "A", mobile: "9876543210", currentStatus: "Class 12" }, now).ok);
  assert.ok(!parseRegistration({ fullName: "Arjun Rao", mobile: "9876543210", dateOfBirth: "2030-01-01", currentStatus: "Class 12" }, now).ok);
  assert.ok(!parseRegistration({ fullName: "Arjun Rao", mobile: "9876543210", currentStatus: "Alien" }, now).ok);
  const optional = parseRegistration({ fullName: "Arjun Rao", mobile: "9876543210", currentStatus: "Class 12" }, now);
  assert.ok(optional.ok);
  const floor = minDob(now);
  assert.match(floor, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(floor <= "2014-01-02" && floor >= "2013-12-30", "age 13 floor");
  assert.ok(!parseRegistration({ fullName: "Arjun Rao", mobile: "9876543210", dateOfBirth: floor, currentStatus: "Class 12" }, now).ok === false);
});

test("database errors map to friendly messages", () => {
  assert.notEqual(enrolmentErrorMessage({ message: "BATCH_FULL" }), "BATCH_FULL");
  assert.notEqual(enrolmentErrorMessage({ message: "BATCH_CLOSED" }), "BATCH_CLOSED");
  assert.notEqual(enrolmentErrorMessage({ code: "23505" }), "23505");
  assert.ok(enrolmentErrorMessage(null).length > 0);
});

test("NDA card goes to the dashboard when registered, registration otherwise", () => {
  const nda = defaultBatches("nda");
  assert.equal(examEntryPath("nda", nda), "/written-examination/nda/batches/sierra-20");
  assert.equal(examEntryPath("nda", nda, "sierra-20"), "/written-examination/nda/dashboard");
  assert.equal(examEntryPath("nda", nda, "other"), "/written-examination/nda/batches/sierra-20");
  assert.equal(examEntryLabel(nda), "Register for Sierra 20");
  assert.equal(examEntryLabel(nda, "sierra-20"), "Open my dashboard");

  const closed = [{ ...nda[0], registration_status: "closed" as const }];
  assert.equal(examEntryPath("nda", closed), "/written-examination/nda#batches");
  assert.equal(examEntryLabel(closed), "View batches");
  assert.equal(examEntryPath("nda", closed, "sierra-20"), "/written-examination/nda/dashboard");

  assert.equal(examEntryPath("cdse", []), "/written-examination/cdse");
  assert.equal(examEntryLabel([], null, "Coming Soon"), "Coming Soon");
});
