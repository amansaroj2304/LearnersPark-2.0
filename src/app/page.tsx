import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Hero } from "@/components/sections/hero";
import {
  ClosingCta,
  Faq,
  HowItWorks,
  Modules,
  WhyLearnersPark,
} from "@/components/sections/home-sections";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <Hero />
        <HowItWorks />
        <Modules />
        <WhyLearnersPark />
        <Faq />
        <ClosingCta />
      </main>
      <SiteFooter />
    </>
  );
}
