import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ExamDetailView } from "@/components/exams/exam-detail-view";
import { canWrite, getAdminState } from "@/lib/admin/auth";
import { getAllExaminations, getExaminationForAdmin } from "@/lib/exams/queries";
import { getBatchesForExam } from "@/lib/exams/batch-queries";

export const instant = false;

export const metadata = { title: "Examination preview | Admin", robots: { index: false, follow: false } };

/**
 * Admin-only student view of one examination. Rendered inside the admin
 * console (already protected by its layout + getAdminState) and read with the
 * service role, so Disabled/Coming Soon exams can be reviewed safely.
 */
export default async function AdminExamPreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const state = await getAdminState();
  if (state.status !== "ok") notFound();

  const { slug } = await params;
  const exam = await getExaminationForAdmin(slug);
  if (!exam) notFound();
  const others = (await getAllExaminations()).filter((e) => e.slug !== exam.slug);
  const batches = await getBatchesForExam(exam.slug);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 px-5 py-4 sm:px-8">
        <Link href="/admin/exams" className="inline-flex items-center gap-2 text-sm font-semibold text-crimson hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Written Examination Management
        </Link>
        {canWrite(state.role) && (
          <span className="text-xs text-ink/50">Preview uses the admin session; students see the public page.</span>
        )}
      </div>
      <div className="overflow-hidden">
        <ExamDetailView exam={exam} others={others} batches={batches} audience={{ isAdmin: true }} preview />
      </div>
    </>
  );
}
