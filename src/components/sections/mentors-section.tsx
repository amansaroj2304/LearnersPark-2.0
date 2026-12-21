import { MentorCard } from "@/components/showcase/mentor-card";
import { SectionHeading } from "@/components/showcase/section-heading";
import { Container } from "@/components/ui/container";
import { TopoLines } from "@/components/ui/decor";
import { getPublicMentors } from "@/lib/showcase/queries";
import { initials, photoUrl } from "@/lib/showcase/types";

export async function MentorsSection() {
  const everyone = await getPublicMentors();
  const mentors = everyone.filter((m) => !m.is_guest);
  const guests = everyone.filter((m) => m.is_guest);
  // No authentic, approved profiles yet: keep the homepage clean.
  if (mentors.length === 0 && guests.length === 0) return null;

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

        {mentors.length > 0 && (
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
        )}

        {guests.length > 0 && (
          <div className="mt-20 border-t border-ink/10 pt-14">
            <div className="flex items-center gap-4">
              <span aria-hidden className="h-[2px] w-10 shrink-0 bg-gold sm:w-14" />
              <p className="text-[0.7rem] font-semibold tracking-[0.25em] text-ink/70 uppercase sm:text-xs">Distinguished guests</p>
            </div>
            <h3 className="mt-4 max-w-3xl text-[clamp(1.5rem,2.8vw,2.25rem)] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink">
              Senior officers who met and inspired our aspirants
            </h3>
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {guests.map((guest) => (
                <li key={guest.id} className="h-full">
                  <MentorCard
                    guest
                    mentor={{
                      slug: guest.slug,
                      name: guest.full_name,
                      initials: initials(guest.full_name),
                      designation: guest.designation,
                      expertise: guest.expertise ?? [],
                      intro: guest.intro,
                      photo: photoUrl(guest.photo_path),
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </Container>
    </section>
  );
}
