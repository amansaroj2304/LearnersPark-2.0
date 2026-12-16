"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { Paperclip, X } from "lucide-react";
import { inputClass, submitClass, textareaClass } from "@/components/mentorship/ui";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.mp3,.m4a,.wav,.mp4,.webm,.mov,.txt,.doc,.docx";
const MAX_FILES = 5;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function SubmissionForm({
  action,
  assignmentId,
  allowFiles,
  label,
  initialContent = "",
  initialLink = "",
}: {
  action: (formData: FormData) => void | Promise<void>;
  assignmentId: string;
  allowFiles: boolean;
  label: string;
  initialContent?: string;
  initialLink?: string;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const picked = Array.from(list);
    const tooBig = picked.filter((file) => file.size > MAX_FILE_BYTES).map((file) => file.name);
    const accepted = picked.filter((file) => file.size > 0 && file.size <= MAX_FILE_BYTES);
    const merged = [...files, ...accepted];
    setFiles(merged.slice(0, MAX_FILES));
    if (merged.length > MAX_FILES) {
      setNote(`Only ${MAX_FILES} files can be attached; the extra ones were ignored.`);
    } else {
      setNote(tooBig.length ? `Over the 25 MB limit and not attached: ${tooBig.join(", ")}` : null);
    }
    // Clearing the native input lets the same file be picked again; the files
    // kept in state are appended to FormData on submit.
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    // The native file input is cleared after picking (so the same file can be
    // picked again), which means its files are gone from FormData. Append the
    // ones kept in state so attachments actually reach the server.
    formData.delete("files");
    for (const file of files) formData.append("files", file);
    startTransition(async () => {
      try {
        await action(formData);
        // The action redirects on success; keep the list only if it threw.
        setFiles([]);
        setNote(null);
      } catch {
        setNote("Could not submit. Your selected files are still attached — please try again.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <div>
        <label className="text-xs font-bold tracking-[0.08em] text-ink/55 uppercase" htmlFor="content">
          Written response
        </label>
        <textarea
          id="content"
          name="content"
          rows={6}
          defaultValue={initialContent}
          placeholder="Type your response, story, situation reactions or self-review here."
          className={`mt-1.5 ${textareaClass}`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-bold tracking-[0.08em] text-ink/55 uppercase" htmlFor="linkUrl">
            Link (optional)
          </label>
          <input
            id="linkUrl"
            name="linkUrl"
            defaultValue={initialLink}
            placeholder="https://drive.google.com/…"
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
        {allowFiles && (
          <div>
            <span className="text-xs font-bold tracking-[0.08em] text-ink/55 uppercase">Files</span>
            <div className="mt-1.5">
              <label className="flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-ink/25 px-3 text-sm font-semibold text-ink/60 hover:border-crimson hover:text-crimson">
                <Paperclip className="h-4 w-4" />
                Attach up to {MAX_FILES} files
                <input
                  ref={inputRef}
                  type="file"
                  name="files"
                  multiple
                  accept={ACCEPT}
                  onChange={(event) => addFiles(event.target.files)}
                  className="hidden"
                />
              </label>
              <p className="mt-1 text-[11px] text-ink/45">
                PDF, images, audio, video or documents · 25 MB each
              </p>
            </div>
          </div>
        )}
      </div>

      {note && (
        <p role="alert" className="text-xs font-semibold text-crimson">
          {note}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center justify-between rounded-lg bg-ink/5 px-3 py-2 text-xs text-ink/70"
            >
              <span className="truncate">
                {file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB
              </span>
              <button
                type="button"
                onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                className="ml-3 text-ink/45 hover:text-crimson"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between gap-4 border-t border-ink/10 pt-4">
        <p className="max-w-md text-xs leading-relaxed text-ink/45">
          Submitting creates a new version. Earlier versions and their evaluations are kept on your
          record.
        </p>
        <button type="submit" disabled={pending} className={submitClass}>
          {pending ? "Uploading and saving…" : label}
        </button>
      </div>
    </form>
  );
}
