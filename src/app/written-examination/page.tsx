import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ExaminationLandingPage } from "@/components/exams/examination-landing-page";
import { getExaminations } from "@/lib/exams/queries";
import { getExamEntries } from "@/lib/exams/batch-queries";

// Examination status is managed in /admin/exams and must be reflected
// immediately, so the page renders per request (same as the homepage).
export const instant = false;

export const metadata: Metadata = {
  title: "Written Examination Preparation | NDA, CDSE, AFCAT & CGCAT | LearnSSB",
  description:
    "Explore upcoming NDA, CDSE, AFCAT and CGCAT written examination preparation resources on LearnSSB.",
  alternates: { canonical: "/written-examination" },
  openGraph: {
    title: "Written Examination Preparation | NDA, CDSE, AFCAT & CGCAT | LearnSSB",
    description:
      "Explore upcoming NDA, CDSE, AFCAT and CGCAT written examination preparation resources on LearnSSB.",
    type: "website",
  },
};

export default async function WrittenExaminationPage() {
  const exams = await getExaminations();
  const entries = await getExamEntries(exams);

  return (
    <>
      <SiteHeader />
      <ExaminationLandingPage exams={exams} entries={entries} />
      <SiteFooter />
    </>
  );
}
