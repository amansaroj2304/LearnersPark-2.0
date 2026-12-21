import { MentorCard } from "@/components/showcase/mentor-card";
import { SectionHeading } from "@/components/showcase/section-heading";
import { Container } from "@/components/ui/container";
import { TopoLines } from "@/components/ui/decor";
import { getPublicMentors } from "@/lib/showcase/queries";
import { initials, photoUrl } from "@/lib/showcase/types";

export async function MentorsSection() {
  const mentors = await getPublicMentors();
  // No authentic, approved profiles yet: keep the homepage clean.
  if (mentors.length === 0) return null;

  return (
    <section
      id="mentors"
      aria-labelledby="mentors-title"
      className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#ffffff_0%,#f3f4eb_100%)]"
    >
      <TopoLines className="pointer-events-none absolute top-0 right-[4%] h-[60%] w-[42%] text-sage-deep/15" />

      <Container className="relative z-10 py-20 sm:py-24 lg:py-28">
        <SectionHeading
          id="mentors-title"
          eyebrow="Meet Our Mentors"
          title="Learn from Those Who Guide You Towards Excellence"
          subtitle="Meet the mentors dedicated to developing your confidence, personality and officer-like qualities."
          tone="light"
          className="mx-auto text-center [&>div]:justify-center"
        />

        <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {mentors.map((mentor) => (
            <li key={mentor.id} className="h-full">
              <MentorCard
                mentor={{
                  slug: mentor.slug,
                  name: mentor.full_name,
                  initials: initials(mentor.full_name),
                  designation: mentor.designation,
                  expertise: mentor.expertise ?? [],
                  intro: mentor.intro,
                  photo: photoUrl(mentor.photo_path),
                }}
              />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
