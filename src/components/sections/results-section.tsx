import { ArrowRight } from "lucide-react";
import { GetStartedDialog } from "@/components/auth/get-started-dialog";
import { ResultCard } from "@/components/showcase/result-card";
import { SectionHeading } from "@/components/showcase/section-heading";
import { StoryCarousel } from "@/components/showcase/story-carousel";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TopoLines, TripleChevron } from "@/components/ui/decor";
import { getPublicStories } from "@/lib/showcase/queries";
import { initials, photoUrl, storyMeta } from "@/lib/showcase/types";

export async function ResultsSection() {
  const stories = await getPublicStories();
  // Nothing verified and consented yet: the section stays off the homepage.
  if (stories.length === 0) return null;

  const cards = stories.map((story) => ({
    key: story.id,
    card: (
      <ResultCard
        story={{
          id: story.id,
          name: story.full_name,
          initials: initials(story.full_name),
          achievement: story.achievement,
          meta: storyMeta(story),
          academy: story.academy,
          year: story.selection_year ? String(story.selection_year) : story.batch,
          testimonial: story.testimonial,
          photo: photoUrl(story.photo_path),
          videoUrl: story.video_url,
        }}
      />
    ),
  }));

  return (
    <section id="results" aria-labelledby="results-title" className="relative isolate overflow-hidden bg-ink text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <TopoLines className="absolute -top-10 right-0 h-[80%] w-[60%] text-white/[0.06]" />
        <TripleChevron className="absolute bottom-[12%] left-[2%] hidden h-[22%] w-auto text-gold/15 lg:block" />
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,rgba(206,154,58,0.10),transparent_55%)]" />
      </div>

      <Container className="relative z-10 py-20 sm:py-24 lg:py-28">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            id="results-title"
            eyebrow="Our Results & Success Stories"
            title="Our Results Speak for Themselves"
            subtitle="Every success story represents dedication, discipline, and the right guidance."
          />
          <GetStartedDialog className={buttonClasses("primary", "lg", "w-full gap-2.5 sm:w-auto sm:min-w-[16.5rem]")}>
            Start Your SSB Journey
            <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.6} />
          </GetStartedDialog>
        </div>

        <div className="mt-12 lg:mt-14">
          <StoryCarousel label="Successful candidates" items={cards.map((c) => c.card)} />
        </div>
      </Container>
    </section>
  );
}
