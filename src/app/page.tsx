import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { WrittenExamSection } from "@/components/exams/written-exam-section";
import { Hero } from "@/components/sections/hero";
import { HomeHeroCarousel } from "@/components/hero/home-hero-carousel";
import { getHeroCarousel } from "@/lib/hero/queries";
import { MentorsSection } from "@/components/sections/mentors-section";
import { ResultsSection } from "@/components/sections/results-section";
import { getExaminations } from "@/lib/exams/queries";
import { getExamEntries } from "@/lib/exams/batch-queries";

// Results and mentor profiles are managed in the admin console and must reflect
// publish/unpublish immediately, so the homepage renders per request.
export const instant = false;

export default async function Home() {
  const exams = await getExaminations();
  const entries = await getExamEntries(exams);
  const { settings, slides } = await getHeroCarousel();
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <HomeHeroCarousel settings={settings} slides={slides}>
          <Hero />
        </HomeHeroCarousel>
        {/* Introduces the upcoming Written Examination section, before the
            major SSB showcase sections. */}
        <WrittenExamSection exams={exams} entries={entries} />
        <ResultsSection />
        <MentorsSection />
      </main>
      <SiteFooter />
    </>
  );
}
