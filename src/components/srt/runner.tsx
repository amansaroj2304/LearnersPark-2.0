"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { playClick } from "@/lib/sound";
import { SRT_TIMINGS } from "@/lib/srt/config";
import { uploadSrtSheet } from "@/app/srt/actions";

type Stage = "intro" | "test" | "upload";

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function SrtRunner({ title, slug, situations }: { title: string; slug: string; situations: string[] }) {
  const perPage = SRT_TIMINGS.perPage;
  const totalPages = Math.ceil(situations.length / perPage);

  const [stage, setStage] = useState<Stage>("intro");
  const [page, setPage] = useState(0);
  const [remaining, setRemaining] = useState<number>(SRT_TIMINGS.totalSeconds);
  const [timeUp, setTimeUp] = useState(false);
  const endsAt = useRef(0);
  const finished = useRef(false);

  const [file, setFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const endTest = useCallback((expired: boolean) => {
    if (finished.current) return;
    finished.current = true;
    playClick("section");
    setTimeUp(expired);
    setStage("upload");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const start = () => {
    finished.current = false;
    setFile(null);
    setFeedback(null);
    setTimeUp(false);
    playClick("section");
    endsAt.current = Date.now() + SRT_TIMINGS.totalSeconds * 1000;
    setRemaining(SRT_TIMINGS.totalSeconds);
    setPage(0);
    setStage("test");
  };

  // Deadline-based countdown: a background tab cannot stretch the 30 minutes.
  useEffect(() => {
    if (stage !== "test") return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) endTest(true);
    };
    tick();
    const id = setInterval(tick, 250);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [stage, endTest]);

  const go = (next: number) => {
    playClick("next");
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitUpload = () => {
    if (!file) {
      setFeedback({ ok: false, message: "Choose a PDF or photo of your written sheet first." });
      return;
    }
    const data = new FormData();
    data.set("file", file);
    data.set("set", slug);
    startTransition(async () => {
      const result = await uploadSrtSheet(data);
      setFeedback(result);
      if (result.ok) {
        setFile(null);
        if (fileInput.current) fileInput.current.value = "";
      }
    });
  };

  const startIndex = page * perPage;
  const pageItems = situations.slice(startIndex, startIndex + perPage);
  const isLast = page === totalPages - 1;

  if (stage === "intro") {
    return (
      <div className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-ink">{title} — instructions</h2>
        <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-ink/65">
          <li>· {situations.length} situations in {totalPages} pages of {perPage}, shown in bold.</li>
          <li>· 30 minutes for the whole set — the clock starts when you press Start.</li>
          <li>· Read each situation and write the first reaction that comes to mind on paper. There is no typing here.</li>
          <li>· The situations stay on screen; use Next page to move through all {totalPages} pages.</li>
          <li>· After the test (or when time runs out) you get an upload step for a scan or photo of your sheet.</li>
        </ul>
        <button
          type="button"
          onClick={start}
          className="mt-4 inline-flex h-10 items-center rounded-lg bg-crimson px-5 text-sm font-semibold text-white hover:bg-crimson-shape"
        >
          Start 30-minute test
        </button>
      </div>
    );
  }

  if (stage === "upload") {
    return (
      <div className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">
            {title} — {timeUp ? "time up" : "test complete"}
          </h2>
          <span className="rounded-full bg-[#2f9e5b]/10 px-3 py-1 text-sm font-semibold text-[#2f7a48]">
            Upload your written sheet
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink/65">
          Write your reactions on paper during the test, then upload a soft copy here — one PDF or one clear photo of
          the sheet.
        </p>

        <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-ink/60">
          <li>· Scan or photograph all {totalPages} pages and combine them into a single PDF if you can.</li>
          <li>· PDF, JPG, PNG or WebP, up to 10 MB.</li>
          <li>· Check that the writing is readable before uploading — write your name and set name on the sheet.</li>
          <li>· The file is saved privately and copied to the Drive folder “srt uploaded” at the next sync.</li>
        </ul>

        <div className="mt-5 rounded-xl border border-dashed border-ink/20 bg-bg-light p-4">
          <label htmlFor="srt-file" className="block text-sm font-semibold text-ink">
            Upload your sheet (PDF or image)
          </label>
          <input
            id="srt-file"
            ref={fileInput}
            type="file"
            accept="application/pdf,image/*"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setFeedback(null);
            }}
            className="mt-2 block w-full text-sm text-ink/70 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-ink/85"
          />
          {file ? <p className="mt-2 text-xs text-ink/55">Selected: {file.name}</p> : null}
          <button
            type="button"
            onClick={submitUpload}
            disabled={pending}
            className="mt-3 inline-flex h-10 items-center rounded-lg bg-crimson px-5 text-sm font-semibold text-white hover:bg-crimson-shape disabled:opacity-60"
          >
            {pending ? "Uploading…" : "Upload sheet"}
          </button>
        </div>

        {feedback ? (
          <p
            className={`mt-3 rounded-lg px-3 py-2 text-sm ${
              feedback.ok ? "bg-[#2f9e5b]/10 text-[#2f7a48]" : "bg-crimson/10 text-crimson"
            }`}
          >
            {feedback.message}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/srt"
            className="inline-flex h-10 items-center rounded-lg border border-ink/15 px-5 text-sm font-semibold text-ink hover:bg-ink/5"
          >
            All SRT sets
          </Link>
          <button
            type="button"
            onClick={start}
            className="inline-flex h-10 items-center rounded-lg border border-ink/15 px-5 text-sm font-semibold text-ink hover:bg-ink/5"
          >
            Take this set again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <p className="text-xs font-semibold text-ink/45">
            Page {page + 1} of {totalPages} · situations {startIndex + 1}–{startIndex + pageItems.length}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-bold tabular-nums ${
            remaining <= 60 ? "bg-crimson text-white" : remaining <= 300 ? "bg-gold/25 text-[#7a5c10]" : "bg-ink/5 text-ink/70"
          }`}
        >
          {fmt(remaining)}
        </span>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
        <div
          className="h-full rounded-full bg-crimson transition-[width] duration-300"
          style={{ width: `${((page + 1) / totalPages) * 100}%` }}
        />
      </div>

      <ol className="mt-5 space-y-3">
        {pageItems.map((q, offset) => (
          <li key={startIndex + offset} className="flex gap-3 rounded-xl border border-ink/10 px-4 py-3.5">
            <span className="mt-0.5 text-sm font-extrabold text-crimson tabular-nums">{startIndex + offset + 1}.</span>
            <p className="text-base font-bold leading-relaxed text-ink sm:text-[17px]">{q}</p>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-xs text-ink/45">
        Write your reaction on paper — there is no typing. Upload your sheet at the end.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => go(page - 1)}
          disabled={page === 0}
          className="inline-flex h-10 items-center rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous page
        </button>
        {isLast ? (
          <button
            type="button"
            onClick={() => endTest(false)}
            className="inline-flex h-10 items-center rounded-lg bg-crimson px-5 text-sm font-semibold text-white hover:bg-crimson-shape"
          >
            Finish &amp; upload
          </button>
        ) : (
          <button
            type="button"
            onClick={() => go(page + 1)}
            className="inline-flex h-10 items-center rounded-lg bg-crimson px-5 text-sm font-semibold text-white hover:bg-crimson-shape"
          >
            Next page
          </button>
        )}
        <button
          type="button"
          onClick={() => endTest(false)}
          className="inline-flex h-10 items-center rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink/70 hover:bg-ink/5"
        >
          End test early
        </button>
      </div>
    </div>
  );
}
