"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  csssSections,
  sectionIndexForQuestion,
} from "@/data/csss-questions";
import type { CsssTestDefinition } from "@/data/csss-tests";
import { Instructions } from "@/components/csss/test/instructions";
import { SectionBrief } from "@/components/csss/test/section-brief";
import { TestScreen } from "@/components/csss/test/test-screen";
import { SubmitModal, type SubmitSummary } from "@/components/csss/test/submit-modal";
import { Analysis } from "@/components/csss/test/analysis";
import { submitAttempt } from "@/lib/attempts";
type Stage = "instructions" | "test" | "analysis";

export function TestRunner({
  test,
  studentName,
}: {
  test: CsssTestDefinition;
  studentName?: string;
}) {
  const totalSeconds = test.durationMinutes * 60;
  const totalQuestions = test.questions.length;
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("instructions");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [visited, setVisited] = useState<Record<number, boolean>>({ 0: true });
  const [startedSections, setStartedSections] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [showSubmit, setShowSubmit] = useState(false);
  const [paused, setPaused] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const secondsRef = useRef(secondsLeft);
  const answersRef = useRef(answers);
  const savedRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);
  // Wall-clock deadline for the whole paper; pause time is added back.
  const deadlineRef = useRef<number | null>(null);
  const pausedAtRef = useRef<number | null>(null);
  const alreadyAttemptedRef = useRef(false);
  const [alreadyAttempted, setAlreadyAttempted] = useState(false);

  const activeSection = sectionIndexForQuestion(current);
  const showBrief = stage === "test" && !startedSections[activeSection];

  useEffect(() => {
    secondsRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const persistResult = useCallback(() => {
    if (savedRef.current) return;
    if (alreadyAttemptedRef.current) return;
    savedRef.current = true;
    const submittedAt = Date.now();
    void submitAttempt({
      testId: test.id,
      answers: answersRef.current,
      startedAt: startedAtRef.current ?? submittedAt,
      submittedAt,
    })
      .then((result) => {
        if (result?.error) {
          if (result.code === "already_attempted") {
            alreadyAttemptedRef.current = true;
            setAlreadyAttempted(true);
          }
          savedRef.current = false;
          setSaveError(result.error);
        } else {
          setSaveError(null);
        }
      })
      .catch(() => {
        savedRef.current = false;
        setSaveError("We couldn't save your attempt. Please try again.");
      });
  }, [test]);

  useEffect(() => {
    if (stage !== "test" || showBrief) return;
    if (paused) {
      if (pausedAtRef.current === null) pausedAtRef.current = Date.now();
      return;
    }
    if (pausedAtRef.current !== null) {
      if (deadlineRef.current !== null) {
        deadlineRef.current += Date.now() - pausedAtRef.current;
      }
      pausedAtRef.current = null;
    }
    const tick = () => {
      const left = Math.max(
        0,
        Math.ceil(((deadlineRef.current ?? Date.now()) - Date.now()) / 1000),
      );
      secondsRef.current = left;
      setSecondsLeft(left);
      if (left <= 0) {
        persistResult();
        setStage("analysis");
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [stage, showBrief, paused, persistResult]);

  const goTo = useCallback((index: number) => {
    setCurrent(index);
    setVisited((prev) => ({ ...prev, [index]: true }));
  }, []);

  const next = useCallback(() => {
    const target = Math.min(current + 1, totalQuestions - 1);
    setCurrent(target);
    setVisited((prev) => ({ ...prev, [target]: true }));
  }, [current, totalQuestions]);

  const advanceOrFinish = useCallback(() => {
    if (current >= totalQuestions - 1) {
      persistResult();
      setStage("analysis");
      return;
    }
    next();
  }, [current, next, persistResult, totalQuestions]);

  const handleSelect = useCallback((questionIndex: number, optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
  }, []);

  const handleMarkForReviewNext = useCallback(() => {
    setMarked((prev) => ({ ...prev, [current]: true }));
    next();
  }, [current, next]);

  const handleClearResponse = useCallback(() => {
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[current];
      return copy;
    });
  }, [current]);

  const resetTest = useCallback(() => {
    setAnswers({});
    setMarked({});
    setVisited({ 0: true });
    setStartedSections({});
    setCurrent(0);
    setSecondsLeft(totalSeconds);
    setShowSubmit(false);
    setPaused(false);
    setSaveError(null);
    deadlineRef.current = null;
    pausedAtRef.current = null;
    answersRef.current = {};
    savedRef.current = false;
    startedAtRef.current = null;
    alreadyAttemptedRef.current = false;
    setAlreadyAttempted(false);
  }, [totalSeconds]);

  const summary: SubmitSummary = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let markedForReview = 0;
    let notVisited = 0;
    test.questions.forEach((_, index) => {
      if (marked[index]) {
        markedForReview += 1;
        return;
      }
      if (answers[index] !== undefined) {
        answered += 1;
        return;
      }
      if (visited[index]) {
        notAnswered += 1;
        return;
      }
      notVisited += 1;
    });
    return {
      questions: totalQuestions,
      answered,
      notAnswered,
      markedForReview,
      notVisited,
    };
  }, [answers, marked, visited, test.questions, totalQuestions]);

  if (stage === "instructions") {
    return (
      <Instructions
        title={test.title}
        durationMinutes={test.durationMinutes}
        maxMarks={totalQuestions * test.marksCorrect}
        totalQuestions={totalQuestions}
        marksCorrect={test.marksCorrect}
        marksWrong={test.marksWrong}
        studentName={studentName}
        onBack={() => router.push("/csss")}
        onBegin={() => {
          startedAtRef.current = Date.now();
          deadlineRef.current = Date.now() + totalSeconds * 1000;
          pausedAtRef.current = null;
          setPaused(false);
          setStage("test");
        }}
      />
    );
  }

  if (stage === "analysis") {
    return (
      <Analysis
        title={test.title}
        questions={test.questions}
        answers={answers}
        marksCorrect={test.marksCorrect}
        marksWrong={test.marksWrong}
        saveError={saveError}
        onRetrySave={alreadyAttempted ? undefined : persistResult}
        onExit={() => {
          resetTest();
          router.push("/csss");
        }}
      />
    );
  }

  if (showBrief) {
    return (
      <SectionBrief
        section={csssSections[activeSection]}
        totalSections={csssSections.length}
        onBegin={() =>
          setStartedSections((prev) => ({ ...prev, [activeSection]: true }))
        }
      />
    );
  }

  return (
    <>
      <TestScreen
        title={test.title}
        questions={test.questions}
        secondsLeft={secondsLeft}
        marksCorrect={test.marksCorrect}
        marksWrong={test.marksWrong}
        current={current}
        answers={answers}
        marked={marked}
        visited={visited}
        onSelect={handleSelect}
        onNavigate={goTo}
        onMarkForReviewNext={handleMarkForReviewNext}
        onClearResponse={handleClearResponse}
        onSaveAndNext={advanceOrFinish}
        onSubmit={() => setShowSubmit(true)}
        paused={paused}
        onPauseChange={setPaused}
        modalOpen={showSubmit}
      />

      {showSubmit && (
        <SubmitModal
          summary={summary}
          onClose={() => setShowSubmit(false)}
          onSubmit={() => {
            setShowSubmit(false);
            persistResult();
            setStage("analysis");
          }}
        />
      )}
    </>
  );
}
