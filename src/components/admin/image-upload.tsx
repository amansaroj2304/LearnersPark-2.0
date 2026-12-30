"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { createUploadTarget } from "@/app/admin/(console)/results/actions";
import { fileSizeLabel, uploadWithProgress } from "@/lib/upload";
import { checkPhoto, photoUrl } from "@/lib/showcase/types";
import { cn } from "@/lib/utils";

const MAX_EDGE = 1600;
const MAX_EDGE_HERO = 2400;
const QUALITY = 0.85;

/** Downscale and re-encode in the browser so storage only ever receives WebP. */
async function compress(file: File, maxEdge: number): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", QUALITY));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
    return new File([blob], name, { type: "image/webp" });
  } catch {
    return file;
  }
}

function extensionFor(type: string) {
  if (type === "image/png") return "png";
  if (type === "image/avif") return "avif";
  if (type === "image/webp") return "webp";
  return "jpg";
}

export function ImageUpload({
  kind,
  initialPath,
  label = "Photograph",
  aspect = "aspect-[4/5]",
}: {
  kind: "results" | "mentors" | "exams" | "hero";
  initialPath?: string | null;
  label?: string;
  aspect?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [path, setPath] = useState(initialPath ?? "");
  const [preview, setPreview] = useState<string | null>(photoUrl(initialPath));
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(null);

  useEffect(() => () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, [preview]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    const basic = checkPhoto(file);
    if (!basic.ok) {
      setMessage({ tone: "error", text: basic.message });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setProgress(0);
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);

    try {
      const optimised = await compress(file, kind === "hero" ? MAX_EDGE_HERO : MAX_EDGE);
      const target = await createUploadTarget(kind, extensionFor(optimised.type));
      if (!target.ok) throw new Error(target.message);
      await uploadWithProgress(
        target.target.path,
        target.target.token,
        optimised,
        (p) => setProgress(p),
        "site-assets",
      );
      setPath(target.target.path);
      setProgress(null);
      setMessage({
        tone: "ok",
        text: optimised.size < file.size ? `Uploaded ${fileSizeLabel(optimised.size)} (from ${fileSizeLabel(file.size)}).` : `Uploaded ${fileSizeLabel(optimised.size)}.`,
      });
    } catch (error) {
      setProgress(null);
      setPreview(photoUrl(path));
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function clear() {
    setPath("");
    setPreview(null);
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const uploading = progress !== null;

  return (
    <div className="flex gap-3">
      <div className={cn("relative w-20 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-[#f7f8f1]", aspect)}>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- blob previews and storage files; sizing is fixed
          <img src={preview} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[11px] text-ink/40">No photo</span>
        )}
        {uploading && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-xs font-bold text-ink">
            {progress}%
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-xs font-semibold text-ink/70">{label}</p>
        <input type="hidden" name="photoPath" value={path} />
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          aria-label={label}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-2.5 text-xs font-semibold text-ink hover:bg-ink/5 disabled:opacity-60"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : path ? <RefreshCw className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}
            {path ? "Replace" : "Upload"}
          </button>
          {path && !uploading && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-crimson/25 px-2.5 text-xs font-semibold text-crimson hover:bg-crimson/5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>
        <p className={cn("text-[11px]", message?.tone === "error" ? "text-crimson" : "text-[#256e42]")}>
          {message?.text ?? "JPG, PNG, WebP or AVIF up to 5 MB. Compressed automatically."}
        </p>
      </div>
    </div>
  );
}
