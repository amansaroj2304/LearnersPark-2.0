import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Hero } from "@/components/sections/hero";
import { MentorsSection } from "@/components/sections/mentors-section";
import { ResultsSection } from "@/components/sections/results-section";

// Results and mentor profiles are managed in the admin console and must reflect
// publish/unpublish immediately, so the homepage renders per request.
export const instant = false;

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <Hero />
        <ResultsSection />
        <MentorsSection />
      </main>
      <SiteFooter />
    </>
  );
}
