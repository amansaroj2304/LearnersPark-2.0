import Image from "next/image";
import { GraduationCap, PlayCircle, Quote } from "lucide-react";
import { cn } from "@/lib/utils";

export type ResultCardData = {
  id: string;
  name: string;
  initials: string;
  achievement: string;
  meta: string[];
  academy: string | null;
  year: string | null;
  testimonial: string | null;
  photo: string | null;
  videoUrl: string | null;
};

export function ResultCard({ story, className }: { story: ResultCardData; className?: string }) {
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:bg-white/[0.07] focus-within:border-gold/50 sm:p-7",
        className,
      )}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-gold transition-transform duration-300 group-hover:scale-x-100" />

      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-gold/70 ring-offset-2 ring-offset-ink">
          {story.photo ? (
            <Image src={story.photo} alt={`${story.name}, selected candidate`} fill sizes="64px" className="object-cover" />
          ) : (
            <span aria-hidden className="flex h-full w-full items-center justify-center bg-white/10 text-lg font-extrabold tracking-wide text-gold">
              {story.initials}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-white">{story.name}</h3>
          <p className="mt-0.5 text-sm font-semibold text-gold">{story.achievement}</p>
        </div>
      </div>

      {(story.meta.length > 0 || story.academy) && (
        <div className="mt-5 flex flex-wrap gap-1.5">
          {story.meta.map((item) => (
            <span key={item} className="rounded-md border border-white/15 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white/80">
              {item}
            </span>
          ))}
        </div>
      )}

      {story.academy && (
        <p className="mt-3 flex items-start gap-2 text-sm text-white/70">
          <GraduationCap aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gold/80" strokeWidth={1.8} />
          {story.academy}
        </p>
      )}

      {story.testimonial && (
        <blockquote className="mt-5 flex-1 border-t border-white/10 pt-5 text-[0.95rem] leading-relaxed text-white/85">
          <Quote aria-hidden className="mb-2 h-5 w-5 text-gold/60" />
          <p>“{story.testimonial}”</p>
        </blockquote>
      )}

      {story.videoUrl && (
        <a
          href={story.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex w-fit items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-bold text-white transition-colors hover:border-gold hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <PlayCircle aria-hidden className="h-4 w-4" />
          Watch video testimonial
        </a>
      )}

      {story.year && <p className="mt-4 text-[11px] font-bold tracking-[0.2em] text-white/40 uppercase">Selected {story.year}</p>}
    </article>
  );
}
