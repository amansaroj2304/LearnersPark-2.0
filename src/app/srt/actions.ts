"use server";

import { getServiceClient } from "@/lib/supabase/service";

export type SrtUploadResult = { ok: boolean; message: string };

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];

function extFor(file: File) {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  if (file.type === "application/pdf") return "pdf";
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

/**
 * Stores a soft copy (PDF or photo) of a candidate's handwritten SRT sheet.
 * Files go to the same private bucket as PPDT sheets, named `SRT-…` so the
 * existing Drive sync picks them up and the folder stays easy to scan.
 */
export async function uploadSrtSheet(formData: FormData): Promise<SrtUploadResult> {
  const file = formData.get("file");
  const set = String(formData.get("set") ?? "practice").replace(/[^a-z0-9-]/gi, "").slice(0, 24) || "practice";

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Choose a PDF or photo of your written sheet first." };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, message: "That file is larger than 10 MB. Try a smaller scan or photo." };
  }
  if (file.type && !ALLOWED.includes(file.type)) {
    return { ok: false, message: "Upload a PDF, JPG, PNG or WebP file." };
  }

  const client = getServiceClient();
  if (!client) {
    return { ok: false, message: "Uploads are not configured on this deployment yet." };
  }

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp =
    `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
    `-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `ppdt/SRT-${stamp}-${set}-${rand}.${extFor(file)}`;

  const bytes = Buffer.from(await file.arrayBuffer());
  const { error } = await client.storage.from("ppdt-uploads").upload(path, bytes, {
    contentType: file.type || "image/jpeg",
    upsert: false,
  });

  if (error) {
    console.error("srt upload failed", error.message);
    return { ok: false, message: "The upload did not go through. Please try again." };
  }

  return {
    ok: true,
    message: `Saved (${path.split("/").pop()}). It is copied to Google Drive at the next sync.`,
  };
}
