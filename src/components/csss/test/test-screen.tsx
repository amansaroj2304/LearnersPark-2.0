"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  FileText,
  ListChecks,
  Maximize,
  Pause,
  Play,
  User,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { cn, splitEmphasis } from "@/lib/utils";
import {
  csssSectionStarts,
  csssSections,
  sectionIndexForQuestion,
  type CsssQuestion,
} from "@/data/csss-questions";
import {
  PaletteGrid,
  PaletteLegend,
  countStatuses,
  type PaletteState,
} from "@/components/csss/test/palette";
import { QuestionVisual } from "@/components/csss/test/question-visual";
import { AudioCue } from "@/components/csss/test/audio-cue";

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

function splitTime(totalSeconds: number) {
  const safe = Math.max(totalSeconds, 0);
  return {
    h: pad(Math.floor(safe / 3600)),
    m: pad(Math.floor((safe % 3600) / 60)),
    s: pad(safe % 60),
  };
}

function estimateSpeechMs(cue: string) {
  const words = cue.trim().split(/\s+/).filter(Boolean).length;
  return 700 + words * 650;
}

function QuestionCountdown({
  delayMs,
  seconds,
  paused,
  onExpire,
}: {
  delayMs: number;
  seconds: number;
  paused: boolean;
  onExpire: () => void;
}) {
  const [remaining, setRemaining] = useState(seconds);
  const [active, setActive] = useState(delayMs === 0);
  const onExpireRef = useRef(onExpire);
  const endsAt = useRef(0);
  const pauseStartedAt = useRef<number | null>(null);
  const fired = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    // Initial state already covers delayMs === 0; only schedule the delay.
    if (delayMs === 0) return;
    const id = setTimeout(() => setActive(true), delayMs);
    return () => clearTimeout(id);
  }, [delayMs]);

  // Wall-clock deadline instead of a chain of timeouts, so a throttled tab
  // cannot stretch the question. Pausing shifts the deadline forward.
  useEffect(() => {
    if (!active) return;
    if (paused) {
      if (pauseStartedAt.current === null) pauseStartedAt.current = Date.now();
      return;
    }
    if (pauseStartedAt.current !== null) {
      endsAt.current += Date.now() - pauseStartedAt.current;
      pauseStartedAt.current = null;
    } else if (endsAt.current === 0) {
      endsAt.current = Date.now() + seconds * 1000;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0 && !fired.current) {
        fired.current = true;
        onExpireRef.current();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [active, paused, seconds]);

  return (
    <span
      className={cn(
        "text-sm font-bold tabular-nums",
        remaining <= 2 ? "text-crimson" : "text-ink",
      )}
    >
      00:{pad(remaining)}
    </span>
  );
}

function FlashGate({ flash, children }: { flash?: string; children: ReactNode }) {
  const [revealed, setRevealed] = useState(!flash);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setRevealed(true), 900);
    return () => clearTimeout(id);
  }, [flash]);

  if (revealed) return <>{children}</>;

  return (
    <div className="flex flex-col items-center justify-center gap-5 py-16">
      <span className="text-xs font-semibold tracking-[0.16em] text-ink/40 uppercase">
        Memorise
      </span>
      <span className="text-4xl font-bold tracking-[0.2em] text-ink tabular-nums sm:text-5xl">
        {flash}
      </span>
    </div>
  );
}

function PromptText({
  text,
  emphasizeAll,
}: {
  text: string;
  emphasizeAll: boolean;
}) {
  const segments = splitEmphasis(text);

  return (
    <p
      className={cn(
        "mb-4 text-base leading-relaxed text-ink last:mb-0",
        emphasizeAll && "font-bold",
      )}
    >
      {segments.map((segment, index) =>
        segment.bold ? (
          <strong key={index} className="font-bold text-ink">
            {segment.text}
          </strong>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </p>
  );
}

export function TestScreen({
  title,
  questions,
  secondsLeft,
  marksCorrect,
  marksWrong,
  current,
  answers,
  marked,
  visited,
  onSelect,
  onNavigate,
  onMarkForReviewNext,
  onClearResponse,
  onSaveAndNext,
  onSubmit,
  paused,
  onPauseChange,
  modalOpen,
}: {
  title: string;
  questions: (CsssQuestion | null)[];
  secondsLeft: number;
  marksCorrect: number;
  marksWrong: number;
  current: number;
  answers: Record<number, number>;
  marked: Record<number, boolean>;
  visited: Record<number, boolean>;
  onSelect: (questionIndex: number, optionIndex: number) => void;
  onNavigate: (questionIndex: number) => void;
  onMarkForReviewNext: () => void;
  onClearResponse: () => void;
  onSaveAndNext: () => void;
  onSubmit: () => void;
  paused: boolean;
  onPauseChange: (paused: boolean) => void;
  modalOpen: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [openSection, setOpenSection] = useState(0);
  const [mobilePalette, setMobilePalette] = useState(false);

  const time = splitTime(secondsLeft);
  const question = questions[current];
  const activeSection = sectionIndexForQuestion(current);
  const sectionStart = csssSectionStarts[activeSection];
  const section = csssSections[activeSection];
  const localNumber = current - sectionStart + 1;
  const state: PaletteState = { current, answers, marked, visited };
  const counts = countStatuses(questions.length, state);
  const selected = answers[current];
  // Questions whose own countdown has run out. Navigation (Save & Next,
  // Mark for Review & Next and the palette) stays open for every other
  // question instead of the old hardcoded global lock.
  const [expired, setExpired] = useState<Record<number, boolean>>({});
  const currentExpired = Boolean(expired[current]);

  const handleNavigate = (questionIndex: number) => {
    onNavigate(questionIndex);
    setOpenSection(sectionIndexForQuestion(questionIndex));
  };

  const handleSaveAndNext = () => {
    const target = Math.min(current + 1, questions.length - 1);
    onSaveAndNext();
    setOpenSection(sectionIndexForQuestion(target));
  };

  const handleExpire = () => {
    setExpired((value) => (value[current] ? value : { ...value, [current]: true }));
    handleSaveAndNext();
  };

  const handleMarkForReviewNext = () => {
    const target = Math.min(current + 1, questions.length - 1);
    onMarkForReviewNext();
    setOpenSection(sectionIndexForQuestion(target));
  };

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen();
    }
  };

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-white">
      <header className="flex h-[64px] shrink-0 items-center gap-2 overflow-hidden border-b border-ink/10 px-3 sm:gap-4 sm:px-6">
        <span className="hidden shrink-0 min-[360px]:block">
          <Logo className="h-8 w-auto shrink-0" />
        </span>
        <span className="hidden truncate text-sm font-medium text-ink/60 md:block">
          {title}
        </span>

        <div className="mx-auto flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <span className="hidden text-sm font-semibold text-ink sm:inline sm:text-base">
            Time Left
          </span>
          <div className="flex items-center gap-1 sm:gap-1.5">
            {[time.h, time.m, time.s].map((part, index) => (
              <span key={index} className="flex items-center gap-1 sm:gap-1.5">
                <span className="flex h-7 min-w-7 items-center justify-center rounded-md bg-ink/85 px-1 text-sm font-bold text-white tabular-nums sm:h-9 sm:min-w-9 sm:px-2 sm:text-base">
                  {part}
                </span>
                {index < 2 && <span className="text-sm font-bold text-ink/70 sm:text-base">:</span>}
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden h-10 items-center gap-2 rounded-lg border border-ink/15 px-4 text-sm font-medium text-ink transition-colors hover:bg-ink/5 sm:flex"
          >
            <Maximize className="h-4 w-4" strokeWidth={2.2} />
            Switch Full Screen
          </button>
          <button
            type="button"
            onClick={() => setMobilePalette(true)}
            aria-label="Question palette"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink/15 text-ink md:hidden"
          >
            <ListChecks className="h-4 w-4" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="flex h-9 shrink-0 items-center rounded-lg bg-crimson px-3 text-sm font-semibold text-white transition-colors hover:bg-crimson-shape md:hidden"
          >
            Submit
          </button>
          <button
            type="button"
            onClick={() => onPauseChange(true)}
            aria-label="Pause test"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-ink/15 px-2 text-sm font-medium text-ink transition-colors hover:bg-ink/5 sm:h-10 sm:px-4"
          >
            <Pause className="h-4 w-4" strokeWidth={2.2} />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-[52px] shrink-0 items-center gap-4 border-b border-ink/10 px-4 sm:px-6">
            <span className="text-xs font-semibold tracking-[0.16em] text-ink/45 uppercase">
              Sections
            </span>
            <span className="rounded-md bg-ink px-6 py-1.5 text-sm font-semibold text-white">
              Test
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-ink/10 px-4 py-4 sm:px-6">
              <h2 className="text-base font-bold text-ink sm:text-lg">
                Question No. {localNumber}
              </h2>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink/70">Marks</span>
                  <span className="rounded-md bg-[#2f9e5b] px-2.5 py-1 text-xs font-bold text-white">
                    +{marksCorrect}
                  </span>
                  <span className="rounded-md bg-crimson px-2.5 py-1 text-xs font-bold text-white">
                    -{marksWrong}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink/70">Time</span>
                  <QuestionCountdown
                    key={current}
                    delayMs={
                      question?.flash
                        ? 900
                        : question?.cue
                          ? estimateSpeechMs(question.cue)
                          : 0
                    }
                    seconds={section.secondsPerQuestion}
                    paused={paused || modalOpen}
                    onExpire={handleExpire}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold text-ink/70">
                  View in
                  <select
                    defaultValue="English"
                    disabled
                    title="Hindi version coming soon"
                    className="h-9 rounded-md border border-ink/15 bg-bg-light px-3 text-sm font-medium text-ink/60"
                  >
                    <option>English</option>
                    <option>Hindi (soon)</option>
                  </select>
                </label>
                <button
                  type="button"
                  disabled
                  title="Question reporting is coming soon"
                  className="flex items-center gap-1.5 text-sm font-semibold text-ink/35"
                >
                  <AlertTriangle className="h-4 w-4" strokeWidth={2.4} />
                  Report
                </button>
              </div>
            </div>

            <div className="px-4 py-8 sm:px-6 lg:px-10">
              <div className="max-w-[900px]">
                {question ? (
                  <FlashGate key={current} flash={question.flash}>
                    <>
                      {question.prompt.split("\n\n").map((paragraph) => (
                        <PromptText
                          key={paragraph}
                          text={paragraph}
                          emphasizeAll={activeSection !== 3}
                        />
                      ))}

                      {question.visual && (
                        <QuestionVisual visual={question.visual} className="mt-6" />
                      )}

                      {question.cue && (
                        <AudioCue
                          cue={question.cue}
                          allowReplay={false}
                          className="mt-6"
                        />
                      )}

                      <div className="mt-8 flex flex-col gap-4">
                        {question.options.map((option, optionIndex) => {
                          const isSelected = selected === optionIndex;
                          return (
                            <button
                              key={optionIndex}
                              type="button"
                              onClick={() => onSelect(current, optionIndex)}
                              disabled={currentExpired}
                              className={cn(
                                currentExpired && "pointer-events-none opacity-60",
                                "flex items-center gap-4 rounded-xl border px-5 py-4 text-left text-[0.98rem] transition-colors",
                                isSelected
                                  ? "border-crimson bg-crimson/5 text-ink"
                                  : "border-ink/15 bg-white text-ink/80 hover:border-ink/30 hover:bg-ink/[0.02]",
                              )}
                            >
                              <span
                                className={cn(
                                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                                  isSelected
                                    ? "border-crimson"
                                    : "border-ink/30",
                                )}
                              >
                                {isSelected && (
                                  <span className="h-2.5 w-2.5 rounded-full bg-crimson" />
                                )}
                              </span>
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  </FlashGate>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-ink/20 bg-bg-light/60 px-6 py-16 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink/8 text-ink/50">
                      <FileText className="h-6 w-6" strokeWidth={1.8} />
                    </span>
                    <p className="text-lg font-bold text-ink">
                      Questions coming soon
                    </p>
                    <p className="max-w-sm text-sm leading-relaxed text-ink/55">
                      Section {section.code} · {section.name} is being prepared.
                      Its {section.questionCount} questions will appear here.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-ink/10 px-2 py-2 sm:px-6">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                onClick={handleMarkForReviewNext}
                className="min-h-10 rounded-lg bg-bg-light-2 px-2.5 py-1.5 text-xs leading-tight font-semibold text-ink transition-colors hover:bg-bg-light-2/70 disabled:pointer-events-none disabled:opacity-50 sm:min-h-11 sm:px-5 sm:text-sm"
              >
                Mark for Review <span className="hidden sm:inline">&amp; Next</span>
              </button>
              <button
                type="button"
                onClick={onClearResponse}
                disabled={selected === undefined}
                className="min-h-10 rounded-lg bg-bg-light-2 px-2.5 py-1.5 text-xs leading-tight font-semibold text-ink transition-colors hover:bg-bg-light-2/70 disabled:pointer-events-none disabled:opacity-50 sm:min-h-11 sm:px-5 sm:text-sm"
              >
                Clear
              </button>
            </div>
            <button
              type="button"
              onClick={handleSaveAndNext}
              className="min-h-10 shrink-0 rounded-lg bg-crimson px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-crimson-shape disabled:pointer-events-none disabled:opacity-50 sm:min-h-11 sm:px-7 sm:text-sm"
            >
              Save &amp; Next
            </button>
          </div>
        </div>

        <aside
          className={cn(
            "relative hidden shrink-0 flex-col border-l border-ink/10 bg-bg-light transition-all duration-200 md:flex",
            collapsed ? "w-[60px]" : "w-[272px] xl:w-[296px]",
          )}
        >
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand palette" : "Collapse palette"}
            className="absolute top-1/2 -left-3.5 z-10 flex h-10 w-7 -translate-y-1/2 items-center justify-center rounded-l-md bg-ink text-white"
          >
            <ChevronRight
              className={cn(
                "h-4 w-4 transition-transform",
                collapsed ? "rotate-180" : "rotate-0",
              )}
              strokeWidth={2.4}
            />
          </button>

          {collapsed ? (
            <div className="flex flex-1 flex-col items-center gap-4 pt-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-bg-light">
                <User className="h-4 w-4" strokeWidth={1.8} />
              </span>
            </div>
          ) : (
            <>
              <div className="flex shrink-0 items-center gap-2.5 border-b border-ink/10 px-4 py-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-bg-light">
                  <User className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <span className="text-sm font-semibold text-ink">
                  Student Name
                </span>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="border-b border-ink/10 px-4 py-4">
                  <PaletteLegend counts={counts} />
                </div>

                <div className="flex flex-col gap-2.5 border-b border-ink/10 px-4 py-4">
                  {csssSections.map((item, index) => {
                    const isOpen = openSection === index;
                    return (
                      <div key={item.code} className="flex flex-col gap-2.5">
                        <button
                          type="button"
                          onClick={() => setOpenSection(isOpen ? -1 : index)}
                          aria-expanded={isOpen}
                          className="flex items-center justify-center gap-1.5 rounded-md bg-ink px-3 py-2 text-center text-xs font-semibold tracking-wide text-white transition-colors hover:bg-ink/90"
                        >
                          {item.name}
                          <ChevronDown
                            className={cn(
                              "h-3.5 w-3.5 transition-transform",
                              isOpen && "rotate-180",
                            )}
                            strokeWidth={2.4}
                          />
                        </button>
                        {isOpen && (
                          <div className="max-h-[240px] overflow-y-auto pr-1">
                            <PaletteGrid
                              start={csssSectionStarts[index]}
                              count={item.questionCount}
                              state={state}
                              expired={expired}
                              onSelect={handleNavigate}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-2.5 border-t border-ink/10 px-4 py-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled
                    title="Question paper view is coming soon"
                    className="h-9 rounded-md border border-ink/15 bg-white text-xs font-medium text-ink/45"
                  >
                    Question Paper
                  </button>
                  <button
                    type="button"
                    disabled
                    title="Instructions are shown before the test starts"
                    className="h-9 rounded-md border border-ink/15 bg-white text-xs font-medium text-ink/45"
                  >
                    Instructions
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onSubmit}
                  className="h-10 w-full rounded-md bg-crimson text-sm font-semibold text-white transition-colors hover:bg-crimson-shape"
                >
                  Submit Test
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      {mobilePalette && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Question palette">
          <button
            type="button"
            aria-label="Close palette"
            onClick={() => setMobilePalette(false)}
            className="absolute inset-0 bg-ink/50"
          />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <h2 className="text-base font-bold text-ink">Question palette</h2>
              <button
                type="button"
                onClick={() => setMobilePalette(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-ink/60 hover:bg-ink/5"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              <PaletteLegend counts={counts} />
              <div className="mt-4 flex flex-col gap-3">
                {csssSections.map((item, index) => (
                  <div key={item.code} className="flex flex-col gap-2">
                    <p className="text-xs font-bold tracking-wide text-ink/60 uppercase">{item.name}</p>
                    <PaletteGrid
                      start={csssSectionStarts[index]}
                      count={item.questionCount}
                      state={state}
                      onSelect={(questionIndex) => {
                        handleNavigate(questionIndex);
                        setMobilePalette(false);
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-ink/10 p-4">
              <button
                type="button"
                onClick={() => {
                  setMobilePalette(false);
                  onSubmit();
                }}
                className="h-11 w-full rounded-lg bg-crimson text-sm font-semibold text-white"
              >
                Submit Test
              </button>
            </div>
          </div>
        </div>
      )}

      {paused && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-ink/80 backdrop-blur-sm">
          <p className="text-2xl font-bold text-bg-light">Test Paused</p>
          <button
            type="button"
            onClick={() => onPauseChange(false)}
            className="flex h-12 items-center gap-2 rounded-lg bg-bg-light px-7 text-sm font-semibold text-ink transition-colors hover:bg-white"
          >
            <Play className="h-4 w-4" strokeWidth={2.4} />
            Resume Test
          </button>
        </div>
      )}
    </div>
  );
}
