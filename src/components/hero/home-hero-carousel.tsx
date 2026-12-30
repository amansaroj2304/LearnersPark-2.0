"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { HeroSlideView } from "./hero-slide";
import type { HeroSettings, HeroSlide } from "@/lib/hero/types";
import { cn } from "@/lib/utils";

const RESUME_AFTER_MS = 10_000;
const SWIPE_THRESHOLD = 48;

/**
 * Homepage hero carousel.
 *
 * Slide 1 is the existing structured hero (`children`), which always renders in
 * flow and therefore defines the section height. Banner slides are layered on
 * top of it, so switching slides never causes layout shift. With a single
 * slide, all navigation chrome is hidden and no timers run.
 */
export function HomeHeroCarousel({
  slides,
  settings,
  children,
}: {
  slides: HeroSlide[];
  settings: HeroSettings;
  children: ReactNode;
}) {
  const total = slides.length + 1;
  const multiple = total > 1;
  const [index, setIndex] = useState(0);
  // Reduced motion: start paused; never autoplay behind the user's back.
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const tabVisible = useTabVisible();
  const [userChoice, setUserChoice] = useState<boolean | null>(null);
  const userPaused = userChoice ?? reducedMotion;
  const setUserPaused = (fn: (p: boolean) => boolean) => setUserChoice(fn(userPaused));
  const [hovering, setHovering] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [holding, setHolding] = useState(false); // pause after manual navigation
  const touch = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback(
    (next: number) => {
      if (!multiple) return;
      setIndex(((next % total) + total) % total);
      setHolding(true);
    },
    [multiple, total],
  );

  // Resume autoplay after a period of inactivity following manual navigation.
  useEffect(() => {
    if (!holding) return;
    const timer = window.setTimeout(() => setHolding(false), RESUME_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [holding]);

  const autoplay = multiple && settings.autoplay && !userPaused && !hovering && !focusWithin && tabVisible && !holding;

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % total), settings.interval_ms);
    return () => window.clearInterval(timer);
  }, [autoplay, settings.interval_ms, total]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (!multiple) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(index + 1);
    }
  }

  const slideLabel = (i: number) => (i === 0 ? "Start your SSB journey" : slides[i - 1]?.heading ?? "");

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Homepage highlights"
      className="relative isolate"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocusCapture={() => setFocusWithin(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
      }}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") return;
        touch.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const start = touch.current;
        touch.current = null;
        if (!start || !multiple) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? index + 1 : index - 1);
      }}
      onPointerCancel={() => (touch.current = null)}
      style={{ touchAction: "pan-y" }}
    >
      {/* Slide 1: existing structured hero, always in flow */}
      <div aria-roledescription="slide" aria-label={`1 of ${total}`} aria-hidden={index !== 0} inert={index !== 0}>
        {children}
      </div>

      {slides.map((slide, i) => {
        const active = index === i + 1;
        return (
          <div
            key={slide.id}
            aria-roledescription="slide"
            aria-label={`${i + 2} of ${total}`}
            aria-hidden={!active}
            inert={!active}
            className={cn(
              "absolute inset-0 transition-[opacity,transform] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
              settings.transition === "slide" && "duration-700",
              settings.transition === "fade" ? "duration-600" : "",
              active ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0",
              !active && settings.transition === "slide" ? "translate-x-10" : "translate-x-0",
              active && settings.transition === "slide" ? "-translate-x-0" : "",
            )}
          >
            <HeroSlideView slide={slide} eager={i === 0} />
          </div>
        );
      })}

      {multiple && (
        <>
          <NavButton
            side="left"
            label="Previous slide"
            onClick={() => go(index - 1)}
          />
          <NavButton side="right" label="Next slide" onClick={() => go(index + 1)} />

          <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full bg-white/85 px-3 py-2 shadow-[0_8px_24px_-12px_rgba(28,30,24,0.5)] backdrop-blur sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0 lg:right-8">
            {settings.autoplay && (
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink/70 transition-colors hover:bg-ink/8 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
              >
                {userPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
            )}
            <div className="flex items-center gap-1.5" role="group" aria-label="Choose slide">
              {Array.from({ length: total }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Show slide ${i + 1}: ${slideLabel(i)}`}
                  aria-current={index === i ? "true" : undefined}
                  className={cn(
                    "h-2.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson",
                    index === i ? "w-6 bg-crimson" : "w-2.5 bg-sage-deep/40 hover:bg-sage-deep/70",
                  )}
                />
              ))}
            </div>
          </div>

          <p aria-live="polite" className="sr-only">
            Slide {index + 1} of {total}: {slideLabel(index)}
          </p>
        </>
      )}
    </div>
  );
}

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", notify);
      return () => mql.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

function useTabVisible() {
  return useSyncExternalStore(
    (notify) => {
      document.addEventListener("visibilitychange", notify);
      return () => document.removeEventListener("visibilitychange", notify);
    },
    () => document.visibilityState !== "hidden",
    () => true,
  );
}

function NavButton({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "absolute top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-ink/15 bg-white/70 text-ink shadow-sm backdrop-blur transition-all hover:bg-white hover:text-crimson focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson sm:flex",
        // The floating WhatsApp/Telegram buttons sit on the right edge.
        side === "left" ? "left-3 lg:left-5" : "right-[84px] lg:right-[92px]",
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={2.4} />
    </button>
  );
}
