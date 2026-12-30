import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ExamDetailView } from "@/components/exams/exam-detail-view";
import { examAccess } from "@/lib/exams/access";
import { getExaminationBySlug, getExaminations } from "@/lib/exams/queries";
import { getBatchesForExam, getMyEnrolmentForExam } from "@/lib/exams/batch-queries";

export const instant = false;

type Params = { params: Promise<{ slug: string }> };

const FALLBACK_DESCRIPTION =
  "Explore upcoming NDA, CDSE, AFCAT and CGCAT written examination preparation resources on LearnSSB.";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const exam = await getExaminationBySlug(slug);
  // Unknown or Disabled: keep the URL out of search indexes (the 404 is next).
  if (!exam) return { title: "Page not found | LearnSSB", robots: { index: false, follow: false } };

  const access = examAccess(exam);
  // Coming Soon pages are honest intros, not finished content: not indexed.
  if (!access.allowed || access.kind !== "public") {
    return {
      title: `${exam.abbreviation} Written Examination Preparation — Coming Soon | LearnSSB`,
      description: `Written examination preparation for the ${exam.full_name} is coming soon on LearnSSB. ${exam.intro}`.slice(0, 300),
      alternates: { canonical: `/written-examination/${exam.slug}` },
      robots: { index: false, follow: true },
    };
  }

  return {
    title: `${exam.abbreviation} Written Examination Preparation | ${exam.full_name} | LearnSSB`,
    description: `${exam.full_name}: ${exam.description ?? exam.intro}`.slice(0, 300) || FALLBACK_DESCRIPTION,
    alternates: { canonical: `/written-examination/${exam.slug}` },
  };
}

export default async function ExaminationDetailPage({ params }: Params) {
  const { slug } = await params;
  const exam = await getExaminationBySlug(slug);
  if (!exam) notFound();

  const [all, batches, mine] = await Promise.all([
    getExaminations(),
    getBatchesForExam(exam.slug),
    getMyEnrolmentForExam(exam.slug),
  ]);
  const others = all.filter((e) => e.slug !== exam.slug);

  return (
    <>
      <SiteHeader />
      <ExamDetailView
        exam={exam}
        others={others}
        batches={batches}
        enrolledBatchSlug={mine.enrolment?.batch.slug ?? null}
      />
      <SiteFooter />
    </>
  );
}
