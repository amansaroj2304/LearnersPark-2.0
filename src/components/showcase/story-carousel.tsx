"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Native scroll-snap carousel: works with touch, trackpads and the keyboard,
 * and the arrow buttons and dots scroll the same track. Shows one card on
 * mobile, two on tablet and three on desktop.
 */
export function StoryCarousel({ items, label }: { items: ReactNode[]; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(1);
  const [edges, setEdges] = useState({ start: true, end: false });

  const readPosition = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const first = track.firstElementChild as HTMLElement | null;
    const step = first ? first.offsetWidth + 24 : track.clientWidth;
    const shown = Math.min(items.length, Math.max(1, Math.round((track.clientWidth + 24) / step)));
    setVisible(shown);
    const maxScroll = track.scrollWidth - track.clientWidth;
    const next = Math.round(track.scrollLeft / step);
    setIndex(Math.min(next, Math.max(0, items.length - shown)));
    setEdges({ start: track.scrollLeft <= 4, end: track.scrollLeft >= maxScroll - 4 });
  }, [items.length]);

  useEffect(() => {
    readPosition();
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(readPosition);
    observer.observe(track);
    return () => observer.disconnect();
  }, [readPosition]);

  function scrollByPage(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;
    const first = track.firstElementChild as HTMLElement | null;
    const step = first ? first.offsetWidth + 24 : track.clientWidth;
    track.scrollBy({ left: step * direction, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  function goTo(target: number) {
    const track = trackRef.current;
    if (!track) return;
    const first = track.firstElementChild as HTMLElement | null;
    const step = first ? first.offsetWidth + 24 : track.clientWidth;
    track.scrollTo({ left: step * target, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className="relative">
      <div
        ref={trackRef}
        onScroll={readPosition}
        tabIndex={0}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-4 focus-visible:ring-offset-ink [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}`}
            className="w-full shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]"
          >
            {item}
          </div>
        ))}
      </div>

      {items.length > visible && (
        <div className="mt-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose a success story">
            {Array.from({ length: items.length - visible + 1 }, (_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Go to story ${i + 1}`}
                onClick={() => goTo(i)}
                className={cn(
                  "h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
                  i === index ? "w-7 bg-gold" : "w-2 bg-white/25 hover:bg-white/50",
                )}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              disabled={edges.start}
              aria-label="Previous stories"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-gold hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-30 disabled:hover:border-white/20 disabled:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              disabled={edges.end}
              aria-label="Next stories"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-gold hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-30 disabled:hover:border-white/20 disabled:hover:text-white"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
