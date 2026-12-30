import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { DiamondShape, TopoLines } from "@/components/ui/decor";
import { heroImageUrl, type HeroSlide } from "@/lib/hero/types";

/**
 * Structured banner slide (Mode B): the photo is a separate asset and every
 * piece of text is real HTML, so it reflows on tablets and phones instead of
 * being cropped out of a flat image.
 */
export function HeroSlideView({ slide, eager }: { slide: HeroSlide; eager: boolean }) {
  const desktop = heroImageUrl(slide.image_path);
  const mobile = heroImageUrl(slide.mobile_image_path) ?? desktop;
  const href = slide.link_href && slide.link_label ? slide.link_href : null;

  return (
    <section
      aria-roledescription="slide"
      aria-label={slide.heading}
      className="relative isolate flex h-full w-full items-center overflow-hidden bg-[linear-gradient(135deg,#f3f4eb_0%,#ecefdf_50%,#e4e7d8_100%)]"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <TopoLines className="absolute top-[4%] left-[-6%] h-[80%] w-[60%] text-sage-deep/15" />
      </div>

      <Container className="relative z-10">
        <div className="grid gap-6 py-8 sm:gap-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14 lg:py-16">
          <div className="min-w-0">
            {slide.eyebrow && (
              <div className="flex items-center gap-4">
                <span aria-hidden className="h-[2px] w-10 shrink-0 bg-crimson sm:w-16" />
                <p className="text-[0.7rem] font-semibold tracking-[0.25em] text-sage-deep uppercase sm:text-sm">
                  {slide.eyebrow}
                </p>
              </div>
            )}
            <h2 className="mt-4 text-[clamp(1.9rem,4.2vw,3.6rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:mt-5">
              {slide.heading}
            </h2>
            {slide.subtitle && (
              <p className="mt-4 max-w-xl text-base text-ink/80 sm:mt-5 sm:text-lg">{slide.subtitle}</p>
            )}
            {href && (
              <Link href={href} className={buttonClasses("outline", "lg", "mt-6 w-fit gap-2 sm:mt-8")}>
                {slide.link_label}
                <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
              </Link>
            )}
          </div>

          {desktop && (
            <figure className="relative mx-auto w-full max-w-[240px] sm:max-w-[300px] lg:max-w-[500px]">
              <DiamondShape className="absolute top-[-12%] left-[-20%] h-[124%] w-auto text-crimson-shape" />
              <div
                aria-hidden
                className="absolute -inset-3 rounded-[34px] border-2 border-crimson/25 sm:-inset-4"
              />
              <div className="relative aspect-square overflow-hidden rounded-[28px] bg-[#e7e9dc] shadow-[0_18px_40px_-18px_rgba(28,30,24,0.45)]">
                <Image
                  src={desktop}
                  alt={slide.alt_text}
                  fill
                  sizes="(min-width: 1024px) 520px, (min-width: 640px) 300px, 240px"
                  priority={eager}
                  loading={eager ? undefined : "lazy"}
                  className={`object-cover object-[50%_22%] ${mobile !== desktop ? "hidden sm:block" : ""}`}
                />
                {mobile && mobile !== desktop && (
                  // eslint-disable-next-line @next/next/no-img-element -- art-directed mobile crop
                  <img src={mobile} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover object-[50%_22%] sm:hidden" />
                )}
              </div>
            </figure>
          )}
        </div>
      </Container>
    </section>
  );
}
