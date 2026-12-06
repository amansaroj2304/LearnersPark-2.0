"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/supabase/service";
import { getStudentContext } from "@/lib/mentorship/access";
import { notify } from "@/lib/mentorship/notify";
import { istInputToIso } from "@/lib/mentorship/constants";

const MAX_FILES = 5;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const ALLOWED_MIME = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "audio/mpeg",
  "audio/mp4",
  "audio/webm",
  "audio/wav",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

function back(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

export async function completeOnboarding(formData: FormData) {
  const context = await getStudentContext();
  if (!context) redirect("/login?next=/mentorship/onboarding");

  const fullName = String(formData.get("fullName") ?? "").trim();
  const mobile = String(formData.get("mobile") ?? "").replace(/\D/g, "").slice(-10);
  const entryType = String(formData.get("entryType") ?? "");
  const exam = String(formData.get("exam") ?? "");
  const attempts = Number(formData.get("attempts") ?? 0);
  const recommended = String(formData.get("recommended") ?? "no") === "yes";
  const targetDate = String(formData.get("targetDate") ?? "");
  const pref = String(formData.get("preference") ?? "");

  if (fullName.length < 3) back("/mentorship/onboarding", "Enter your full name.");
  if (mobile.length !== 10) back("/mentorship/onboarding", "Enter a valid 10-digit mobile number.");
  if (!entryType) back("/mentorship/onboarding", "Choose your SSB entry type.");
  if (!exam) back("/mentorship/onboarding", "Choose the examination you are preparing for.");
  if (!Number.isFinite(attempts) || attempts < 0 || attempts > 10)
    back("/mentorship/onboarding", "Previous attempts must be between 0 and 10.");
  if (targetDate && Number.isNaN(Date.parse(targetDate)))
    back("/mentorship/onboarding", "Enter a valid SSB target date.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("students")
    .update({
      full_name: fullName,
      mobile,
      entry_type: entryType,
      exam,
      attempts,
      recommended_before: recommended,
      target_date: targetDate || null,
      mentorship_pref: pref || null,
      onboarded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", context.student.id);

  if (error) back("/mentorship/onboarding", "Could not save your profile. Please try again.");

  revalidatePath("/mentorship", "layout");
  redirect("/mentorship/dashboard");
}

export async function submitAssignment(formData: FormData) {
  const context = await getStudentContext();
  if (!context) redirect("/login?next=/mentorship/assignments");

  const assignmentId = String(formData.get("assignmentId") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const linkUrl = String(formData.get("linkUrl") ?? "").trim();
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const destination = `/mentorship/assignments/${assignmentId}`;

  if (!assignmentId) back("/mentorship/assignments", "Missing assignment.");
  if (!content && !linkUrl && files.length === 0)
    back(destination, "Add a written response, a link or at least one file.");
  if (linkUrl && !/^https?:\/\//i.test(linkUrl))
    back(destination, "Links must start with http:// or https://.");
  if (files.length > MAX_FILES) back(destination, `Attach at most ${MAX_FILES} files.`);
  for (const file of files) {
    if (file.size > MAX_FILE_BYTES) back(destination, `${file.name} is larger than 25 MB.`);
    if (!ALLOWED_MIME.includes(file.type))
      back(destination, `${file.name} is not an accepted file type.`);
  }

  const supabase = await createClient();

  const { data: assignment } = await supabase
    .from("assignments")
    .select("id,title,status,allow_files")
    .eq("id", assignmentId)
    .eq("status", "published")
    .maybeSingle();
  if (!assignment) back("/mentorship/assignments", "This assignment is not available.");

  const { data: latest } = await supabase
    .from("submissions")
    .select("id,version,resubmission_allowed,status")
    .eq("assignment_id", assignmentId)
    .eq("student_id", context.student.id)
    .eq("is_latest", true)
    .maybeSingle();

  if (latest && !latest.resubmission_allowed)
    back(destination, "Your mentor has not opened this submission for resubmission yet.");

  const version = (latest?.version ?? 0) + 1;

  if (latest) {
    await supabase.from("submissions").update({ is_latest: false }).eq("id", latest.id);
  }

  const { data: submission, error } = await supabase
    .from("submissions")
    .insert({
      assignment_id: assignmentId,
      student_id: context.student.id,
      version,
      content: content || null,
      link_url: linkUrl || null,
      status: "submitted",
      resubmission_allowed: false,
      is_latest: true,
    })
    .select("id")
    .single();

  if (error || !submission) {
    back(destination, "Could not save your submission. Please try again.");
  }

  if (files.length) {
    const service = getServiceClient();
    if (!service) back(destination, "File storage is not configured on this deployment.");
    for (const file of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
      const path = `mentorship/${context.student.id}/${assignmentId}/v${version}/${randomUUID()}-${safeName}`;
      const { error: uploadError } = await service.storage
        .from("mentorship")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        console.error("mentorship upload failed", uploadError.message);
        back(destination, `Upload failed for ${file.name}. Please try again.`);
      }
      await supabase.from("submission_files").insert({
        submission_id: submission.id,
        storage_path: path,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
      });
    }
  }

  if (context.mentor) {
    await notify({
      userId: context.mentor.userId,
      kind: "submission",
      title: "New submission to review",
      body: `${context.student.full_name || "A student"} submitted "${assignment.title}" (v${version}).`,
      href: `/mentor/evaluations/${submission.id}`,
    });
  }

  revalidatePath("/mentorship/assignments");
  revalidatePath(destination);
  revalidatePath("/mentor/evaluations");
  redirect(`${destination}?submitted=1`);
}

export async function sendMessage(formData: FormData) {
  const context = await getStudentContext();
  if (!context) redirect("/login?next=/mentorship/mentor");
  if (!context.mentor) back("/mentorship/mentor", "A mentor is not assigned yet.");

  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 2) back("/mentorship/mentor", "Write a message before sending.");
  if (body.length > 4000) back("/mentorship/mentor", "Keep messages under 4000 characters.");

  const supabase = await createClient();
  const { error } = await supabase.from("messages").insert({
    student_id: context.student.id,
    mentor_id: context.mentor.mentorId,
    sender_id: context.userId,
    body,
  });
  if (error) back("/mentorship/mentor", "Message could not be sent.");

  await notify({
    userId: context.mentor.userId,
    kind: "message",
    title: "New message from your student",
    body: body.slice(0, 140),
    href: `/mentor/students/${context.student.id}`,
  });

  revalidatePath("/mentorship/mentor");
  revalidatePath(`/mentor/students/${context.student.id}`);
  redirect("/mentorship/mentor");
}

export async function requestSession(formData: FormData) {
  const context = await getStudentContext();
  if (!context) redirect("/login?next=/mentorship/sessions");
  if (!context.mentor) back("/mentorship/sessions", "A mentor is not assigned yet.");

  const topic = String(formData.get("topic") ?? "").trim();
  const preferred = String(formData.get("preferredAt") ?? "");
  if (topic.length < 3) back("/mentorship/sessions", "Describe what you want to cover.");

  const supabase = await createClient();
  const { error } = await supabase.from("session_requests").insert({
    student_id: context.student.id,
    mentor_id: context.mentor.mentorId,
    topic,
    preferred_at: preferred ? istInputToIso(preferred) : null,
    status: "pending",
  });
  if (error) back("/mentorship/sessions", "Request could not be sent.");

  await notify({
    userId: context.mentor.userId,
    kind: "session",
    title: "Session request",
    body: `${context.student.full_name || "A student"} asked for a session: ${topic.slice(0, 100)}`,
    href: "/mentor/sessions",
  });

  revalidatePath("/mentorship/sessions");
  revalidatePath("/mentor/sessions");
  redirect("/mentorship/sessions?requested=1");
}

export async function markNotificationsRead() {
  const context = await getStudentContext();
  if (!context) redirect("/login?next=/mentorship/notifications");
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", context.userId)
    .is("read_at", null);
  revalidatePath("/mentorship/notifications");
  redirect("/mentorship/notifications");
}
