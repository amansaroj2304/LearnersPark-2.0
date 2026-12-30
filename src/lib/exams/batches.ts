/**
 * Written Examination batches (e.g. NDA "Sierra 20"). Pure helpers only, so
 * they can be unit tested; database access lives in `./batch-queries`.
 */

export type RegistrationStatus = "open" | "closed";

export type ExamBatch = {
  id: string;
  examination_slug: string;
  slug: string;
  name: string;
  description: string | null;
  starts_on: string | null;
  registration_status: RegistrationStatus;
  capacity: number | null;
  sort_order: number;
  created_at: string;
};

export type BatchWithSeats = ExamBatch & { registered: number };

export type Enrolment = {
  id: string;
  batch_id: string;
  student_id: string;
  full_name: string;
  mobile: string | null;
  date_of_birth: string | null;
  current_status: string | null;
  status: "registered" | "cancelled";
  enrolled_at: string;
};

export const BATCH_COLUMNS =
  "id,examination_slug,slug,name,description,starts_on,registration_status,capacity,sort_order,created_at";

export const ENROLMENT_COLUMNS =
  "id,batch_id,student_id,full_name,mobile,date_of_birth,current_status,status,enrolled_at";

export const CURRENT_STATUSES = ["Class 11", "Class 12", "Passed Class 12", "Other"] as const;

/** Built-in NDA batch, used while 0013 has not been applied. */
export const DEFAULT_BATCHES: BatchWithSeats[] = [
  {
    id: "default-nda-sierra-20",
    examination_slug: "nda",
    slug: "sierra-20",
    name: "Sierra 20",
    description:
      "The first NDA written examination preparation batch. Register now to secure your seat; your batch dashboard opens as soon as the first resources are published.",
    starts_on: null,
    registration_status: "open",
    capacity: null,
    registered: 0,
    sort_order: 1,
    created_at: "2026-12-30T00:00:00Z",
  },
];

export function defaultBatches(examSlug: string) {
  return DEFAULT_BATCHES.filter((b) => b.examination_slug === examSlug);
}

export function seatsLeft(batch: Pick<BatchWithSeats, "capacity" | "registered">) {
  return batch.capacity === null ? null : Math.max(0, batch.capacity - batch.registered);
}

export function isBatchFull(batch: BatchWithSeats) {
  const left = seatsLeft(batch);
  return left !== null && left <= 0;
}

export function canRegister(batch: BatchWithSeats) {
  return batch.registration_status === "open" && !isBatchFull(batch);
}

/** Short label shown on the batch pill, e.g. "Registration open" / "Full". */
export function registrationLabel(batch: BatchWithSeats) {
  if (batch.registration_status !== "open") return "Registration closed";
  if (isBatchFull(batch)) return "Batch full";
  const left = seatsLeft(batch);
  return left === null ? "Registration open" : `Registration open · ${left} seats left`;
}

export function batchPath(examSlug: string, batchSlug: string) {
  return `/written-examination/${examSlug}/batches/${batchSlug}`;
}

export function batchDashboardPath(examSlug: string) {
  return `/written-examination/${examSlug}/dashboard`;
}

export type ExamEntry = { href: string; label: string };

/**
 * Where an examination card leads: the batch dashboard for a registered
 * student, the open batch's registration for everyone else, and the normal
 * examination page when the examination has no batches.
 */
export function examEntryPath(examSlug: string, batches: BatchWithSeats[], enrolledBatchSlug?: string | null) {
  if (!batches.length) return `/written-examination/${examSlug}`;
  if (enrolledBatchSlug && batches.some((b) => b.slug === enrolledBatchSlug)) return batchDashboardPath(examSlug);
  const open = batches.find(canRegister);
  return open ? batchPath(examSlug, open.slug) : `/written-examination/${examSlug}#batches`;
}

export function examEntryLabel(batches: BatchWithSeats[], enrolledBatchSlug?: string | null, fallback = "Coming Soon") {
  if (!batches.length) return fallback;
  if (enrolledBatchSlug && batches.some((b) => b.slug === enrolledBatchSlug)) return "Open my dashboard";
  const open = batches.find(canRegister);
  return open ? `Register for ${open.name}` : "View batches";
}

export function formatBatchDate(value: string | null | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

// ---------------------------------------------------------------------------
// Registration form (shared by the server action and unit tests)
// ---------------------------------------------------------------------------

export type RegistrationValues = {
  full_name: string;
  mobile: string;
  date_of_birth: string | null;
  current_status: string | null;
};

export type RegistrationResult = { ok: true; values: RegistrationValues } | { ok: false; error: string };

/** Youngest accepted date of birth (age 13+) — a sanity check, not an eligibility rule. */
export function minDob(now = new Date()) {
  const d = new Date(now);
  d.setFullYear(d.getFullYear() - 13);
  return d.toISOString().slice(0, 10);
}

export function parseRegistration(bag: Record<string, string | undefined>, now = new Date()): RegistrationResult {
  const full_name = (bag.fullName ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  const mobile = (bag.mobile ?? "").replace(/\D/g, "").slice(-10);
  const dob = (bag.dateOfBirth ?? "").trim();
  const status = (bag.currentStatus ?? "").trim();

  if (full_name.length < 3) return { ok: false, error: "Enter your full name as on your school records." };
  if (mobile.length !== 10) return { ok: false, error: "Enter a valid 10-digit mobile number." };
  if (dob) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(Date.parse(dob))) {
      return { ok: false, error: "Enter a valid date of birth." };
    }
    if (dob > minDob(now) || dob < "1960-01-01") return { ok: false, error: "Please check your date of birth." };
  }
  if (status && !(CURRENT_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, error: "Choose your current class or status." };
  }
  return { ok: true, values: { full_name, mobile, date_of_birth: dob || null, current_status: status || null } };
}

/** Friendly message for database guard errors raised by exam_batch_guard(). */
export function enrolmentErrorMessage(error: { code?: string; message?: string } | null) {
  const msg = error?.message ?? "";
  if (msg.includes("BATCH_FULL")) return "This batch is now full. Please choose another batch.";
  if (msg.includes("BATCH_CLOSED")) return "Registration for this batch has closed.";
  if (msg.includes("BATCH_NOT_FOUND")) return "That batch no longer exists.";
  if (error?.code === "23505") return "ALREADY_REGISTERED";
  if (error?.code === "42P01" || error?.code === "PGRST205") return "Batch registration is not available right now.";
  return "Registration could not be completed. Please try again.";
}
