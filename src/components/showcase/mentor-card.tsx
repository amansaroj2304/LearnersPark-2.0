import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type MentorCardData = {
  slug: string;
  name: string;
  initials: string;
  designation: string | null;
  expertise: string[];
  intro: string | null;
  photo: string | null;
};

export function MentorCard({ mentor, guest = false }: { mentor: MentorCardData; guest?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_1px_0_rgba(6,21,13,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/60 hover:shadow-[0_24px_48px_-24px_rgba(6,21,13,0.35)] focus-within:border-gold/60">
      <div className="relative aspect-[4/5] overflow-hidden bg-ink">
        {mentor.photo ? (
          <Image
            src={mentor.photo}
            alt={`${mentor.name}, ${mentor.designation ?? "mentor"}`}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 100vw"
            loading="lazy"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <span aria-hidden className="flex h-full w-full items-center justify-center bg-[linear-gradient(160deg,#1b2a22,#06150d)] text-5xl font-extrabold tracking-wide text-gold/80">
            {mentor.initials}
          </span>
        )}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(to_top,rgba(6,21,13,0.75),transparent)]" />
        <span aria-hidden className="absolute bottom-0 left-0 h-[3px] w-0 bg-gold transition-all duration-300 group-hover:w-full" />
        {guest && (
          <span className="absolute top-3 left-3 rounded-md bg-gold px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] text-ink uppercase">
            Distinguished guest
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-lg font-bold tracking-[-0.01em] text-ink">
          <Link href={`/mentors/${mentor.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {mentor.name}
          </Link>
        </h3>
        {mentor.designation && <p className="mt-1 text-sm font-semibold text-crimson">{mentor.designation}</p>}

        {mentor.expertise.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Areas of expertise">
            {mentor.expertise.slice(0, 4).map((tag) => (
              <li key={tag} className="rounded-md bg-bg-light px-2 py-0.5 text-[11px] font-semibold text-olive-deep">
                {tag}
              </li>
            ))}
            {mentor.expertise.length > 4 && (
              <li className="rounded-md bg-bg-light px-2 py-0.5 text-[11px] font-semibold text-ink/50">+{mentor.expertise.length - 4}</li>
            )}
          </ul>
        )}

        {mentor.intro && <p className="mt-4 line-clamp-3 flex-1 text-sm leading-relaxed text-ink/65">{mentor.intro}</p>}

        <span
          className={cn(
            "mt-5 inline-flex w-fit items-center gap-2 text-sm font-bold text-ink transition-colors group-hover:text-crimson",
          )}
        >
          {guest ? "View Profile" : "View Full Profile"}
          <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          <span className="sr-only">of {mentor.name}</span>
        </span>
      </div>
    </article>
  );
}
