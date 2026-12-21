import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Briefcase, GraduationCap, AtSign, Globe, Link2, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { GetStartedDialog } from "@/components/auth/get-started-dialog";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TopoLines } from "@/components/ui/decor";
import { getPublicMentorBySlug } from "@/lib/showcase/queries";
import { initials, photoUrl } from "@/lib/showcase/types";

export const instant = false;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const mentor = await getPublicMentorBySlug(slug);
  if (!mentor) return { title: "Mentor not found | Learners Park", robots: { index: false, follow: false } };
  const title = `${mentor.full_name}${mentor.designation ? `, ${mentor.designation}` : ""} | SSB Mentor | Learners Park`;
  const description =
    mentor.intro?.slice(0, 155) ??
    `Meet ${mentor.full_name}, an SSB mentor at Learners Park${mentor.expertise.length ? ` specialising in ${mentor.expertise.slice(0, 3).join(", ")}` : ""}.`;
  const image = photoUrl(mentor.photo_path);
  return {
    title,
    description,
    alternates: { canonical: `/mentors/${mentor.slug}` },
    openGraph: {
      title,
      description,
      type: "profile",
      images: image ? [{ url: image, alt: mentor.full_name }] : undefined,
    },
  };
}

export default async function MentorProfilePage({ params }: Params) {
  const { slug } = await params;
  const mentor = await getPublicMentorBySlug(slug);
  if (!mentor) notFound();

  const photo = photoUrl(mentor.photo_path);
  const ssbPhoto = photoUrl(mentor.ssb_photo_path);
  const links = [
    { href: mentor.linkedin_url, label: "LinkedIn", icon: Link2 },
    { href: mentor.instagram_url, label: "Instagram", icon: AtSign },
    { href: mentor.website_url, label: "Website", icon: Globe },
  ].filter((l): l is { href: string; label: string; icon: typeof Globe } => Boolean(l.href));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: mentor.full_name,
    jobTitle: mentor.designation ?? undefined,
    description: mentor.intro ?? undefined,
    image: photo ?? undefined,
    url: `/mentors/${mentor.slug}`,
    knowsAbout: mentor.expertise.length ? mentor.expertise : undefined,
    alumniOf: mentor.qualifications.length ? mentor.qualifications : undefined,
    sameAs: links.map((l) => l.href),
    worksFor: { "@type": "EducationalOrganization", name: "Learners Park", url: "https://www.learnssb.online/" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <section className="relative isolate overflow-hidden bg-ink text-white">
          <TopoLines className="pointer-events-none absolute -top-10 right-0 h-full w-[55%] text-white/[0.05]" />
          <Container className="relative z-10 py-12 sm:py-16 lg:py-20">
            <Link href="/#mentors" className="inline-flex items-center gap-2 text-sm font-semibold text-white/70 transition-colors hover:text-gold">
              <ArrowLeft aria-hidden className="h-4 w-4" />
              All mentors
            </Link>

            <div className="mt-8 grid gap-10 md:grid-cols-[280px_1fr] lg:grid-cols-[340px_1fr] lg:gap-14">
              <div className="relative aspect-[4/5] w-full max-w-[340px] overflow-hidden rounded-2xl ring-1 ring-gold/40">
                {photo ? (
                  <Image src={photo} alt={`${mentor.full_name}, ${mentor.designation ?? "mentor"}`} fill priority sizes="(min-width: 1024px) 340px, 80vw" className="object-cover" />
                ) : (
                  <span aria-hidden className="flex h-full w-full items-center justify-center bg-white/[0.06] text-6xl font-extrabold text-gold/80">
                    {initials(mentor.full_name)}
                  </span>
                )}
              </div>

              <div className="max-w-3xl self-center">
                <p className="text-[0.7rem] font-semibold tracking-[0.25em] text-gold uppercase sm:text-xs">Mentor profile</p>
                <h1 className="mt-3 text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">{mentor.full_name}</h1>
                {mentor.designation && <p className="mt-2 text-lg font-semibold text-gold">{mentor.designation}</p>}
                {mentor.intro && <p className="mt-5 text-lg leading-relaxed text-white/80">{mentor.intro}</p>}

                {mentor.expertise.length > 0 && (
                  <ul className="mt-6 flex flex-wrap gap-2" aria-label="Areas of expertise">
                    {mentor.expertise.map((tag) => (
                      <li key={tag} className="rounded-lg border border-white/15 px-3 py-1 text-sm font-semibold text-white/85">
                        {tag}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <GetStartedDialog className={buttonClasses("primary", "md")}>
                    Start Your SSB Journey
                    <ArrowRight aria-hidden className="h-4 w-4" />
                  </GetStartedDialog>
                  {links.map(({ href, label, icon: Icon }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer me"
                      className="inline-flex h-12 items-center gap-2 rounded-lg border border-white/20 px-4 text-sm font-semibold text-white transition-colors hover:border-gold hover:text-gold"
                    >
                      <Icon aria-hidden className="h-4 w-4" />
                      {label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </Container>
        </section>

        <section className="bg-bg-light">
          <Container className="grid gap-6 py-14 sm:py-16 md:grid-cols-3 lg:gap-10">
            <ProfileBlock icon={GraduationCap} title="Educational qualifications" empty="Not listed yet.">
              {mentor.qualifications.length > 0 && (
                <ul className="space-y-1.5">
                  {mentor.qualifications.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              )}
            </ProfileBlock>
            <ProfileBlock icon={Briefcase} title="Professional background and experience" empty="Not listed yet.">
              {mentor.background && <p className="whitespace-pre-line">{mentor.background}</p>}
            </ProfileBlock>
            <ProfileBlock icon={Sparkles} title="SSB preparation expertise" empty="Not listed yet.">
              {mentor.expertise.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {mentor.expertise.map((tag) => (
                    <li key={tag} className="rounded-md bg-white px-2.5 py-1 text-sm font-semibold text-olive-deep">
                      {tag}
                    </li>
                  ))}
                </ul>
              )}
            </ProfileBlock>
          </Container>

          {ssbPhoto && (
            <Container className="pb-16">
              <div className="mx-auto max-w-[1100px]">
              <figure className="overflow-hidden rounded-2xl border border-ink/10 bg-ink">
                <div className="relative aspect-[3/2] w-full">
                  <Image
                    src={ssbPhoto}
                    alt={mentor.ssb_photo_caption ?? `${mentor.full_name} at an SSB board`}
                    fill
                    loading="lazy"
                    sizes="(min-width: 1680px) 1548px, 100vw"
                    className="object-cover"
                  />
                </div>
                {mentor.ssb_photo_caption && (
                  <figcaption className="px-6 py-4 text-sm text-white/75">{mentor.ssb_photo_caption}</figcaption>
                )}
              </figure>
              </div>
            </Container>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function ProfileBlock({
  icon: Icon,
  title,
  empty,
  children,
}: {
  icon: typeof Globe;
  title: string;
  empty: string;
  children: React.ReactNode;
}) {
  const hasContent = Boolean(children);
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-6">
      <h2 className="flex items-center gap-2.5 text-sm font-bold tracking-[0.08em] text-ink uppercase">
        <Icon aria-hidden className="h-5 w-5 text-gold" strokeWidth={1.8} />
        {title}
      </h2>
      <div className="mt-4 text-[0.95rem] leading-relaxed text-ink/70">{hasContent ? children : empty}</div>
    </div>
  );
}
