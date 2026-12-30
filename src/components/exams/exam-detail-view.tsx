import { examAccess, canOpenResources, type ExamAudience } from "@/lib/exams/access";
import type { Examination } from "@/lib/exams/types";
import type { BatchWithSeats } from "@/lib/exams/batches";
import { ComingSoonPage } from "./coming-soon-page";
import { ExaminationResourceContainer } from "./resource-container";

/**
 * ExamDetailView — what a visitor sees at /written-examination/<slug>.
 * The decision comes from ExaminationAccessGuard only; pages never branch on
 * status themselves. Admins may preview a Coming Soon exam (read-only page).
 */
export function ExamDetailView({
  exam,
  others,
  audience,
  preview = false,
  batches = [],
  enrolledBatchSlug = null,
}: {
  exam: Examination;
  others?: Examination[];
  audience?: ExamAudience;
  preview?: boolean;
  batches?: BatchWithSeats[];
  enrolledBatchSlug?: string | null;
}) {
  const access = examAccess(exam, audience);
  if (canOpenResources(access)) {
    return <ExaminationResourceContainer exam={exam} batches={batches} enrolledBatchSlug={enrolledBatchSlug} />;
  }
  return <ComingSoonPage exam={exam} others={others} preview={preview} batches={batches} enrolledBatchSlug={enrolledBatchSlug} />;
}
