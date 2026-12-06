"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMentorContext, mentorHasStudent } from "@/lib/mentorship/access";
import { notify } from "@/lib/mentorship/notify";
import { formatDateTime, istInputToIso } from "@/lib/mentorship/constants";

function back(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

export async function applyAsMentor(formData: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login?next=/mentor/apply");

  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").replace(/\D/g, "").slice(-10);
  const qualification = String(formData.get("qualification") ?? "").trim();
  const experience = String(formData.get("experience") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const expertise = formData.getAll("expertise").map(String).filter(Boolean);
  const capacity = Number(formData.get("capacity") ?? 25);

  if (fullName.length < 3) back("/mentor/apply", "Enter your full name.");
  if (phone.length !== 10) back("/mentor/apply", "Enter a valid 10-digit mobile number.");
  if (!qualification) back("/mentor/apply", "Add your qualification.");
  if (expertise.length === 0) back("/mentor/apply", "Select at least one area of expertise.");
  if (bio.length < 40) back("/mentor/apply", "Write at least a short professional biography.");

  const { error } = await supabase.from("mentor_profiles").upsert(
    {
      user_id: claims.sub,
      full_name: fullName,
      email: claims.email ?? "",
      phone,
      qualification,
      experience,
      expertise,
      bio,
      capacity: Math.max(1, Math.min(200, capacity || 25)),
    },
    { onConflict: "user_id" },
  );
  if (error) back("/mentor/apply", "Could not submit your application. Please try again.");

  redirect("/mentor?applied=1");
}

export async function updateMentorProfile(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");

  const supabase = await createClient();
  const expertise = formData.getAll("expertise").map(String).filter(Boolean);
  const { error } = await supabase
    .from("mentor_profiles")
    .update({
      full_name: String(formData.get("fullName") ?? mentor.profile.full_name).trim(),
      phone: String(formData.get("phone") ?? "").replace(/\D/g, "").slice(-10) || null,
      qualification: String(formData.get("qualification") ?? "").trim() || null,
      experience: String(formData.get("experience") ?? "").trim() || null,
      bio: String(formData.get("bio") ?? "").trim() || null,
      expertise,
      capacity: Math.max(1, Math.min(200, Number(formData.get("capacity") ?? mentor.profile.capacity))),
      updated_at: new Date().toISOString(),
    })
    .eq("id", mentor.profile.id);
  if (error) back("/mentor/profile", "Profile could not be saved.");

  revalidatePath("/mentor/profile");
  redirect("/mentor/profile?saved=1");
}

export async function saveAvailability(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");

  const supabase = await createClient();
  const rows: { mentor_id: string; weekday: number; start_time: string; end_time: string }[] = [];
  for (let day = 0; day < 7; day += 1) {
    const enabled = formData.get(`day-${day}`) === "on";
    const start = String(formData.get(`start-${day}`) ?? "");
    const end = String(formData.get(`end-${day}`) ?? "");
    if (enabled && start && end && start < end) {
      rows.push({ mentor_id: mentor.profile.id, weekday: day, start_time: start, end_time: end });
    }
  }

  await supabase.from("mentor_availability").delete().eq("mentor_id", mentor.profile.id);
  if (rows.length) {
    const { error } = await supabase.from("mentor_availability").insert(rows);
    if (error) back("/mentor/availability", "Availability could not be saved.");
  }

  revalidatePath("/mentor/availability");
  redirect("/mentor/availability?saved=1");
}

export async function evaluateSubmission(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");
  if (mentor.profile.status !== "approved") back("/mentor", "Your mentor account is not approved yet.");

  const submissionId = String(formData.get("submissionId") ?? "");
  const category = String(formData.get("category") ?? "");
  const overall = Number(formData.get("overall") ?? 0);
  const summary = String(formData.get("summary") ?? "").trim();
  const strengths = String(formData.get("strengths") ?? "").trim();
  const improvements = String(formData.get("improvements") ?? "").trim();
  const nextActivities = String(formData.get("nextActivities") ?? "").trim();
  const followUp = String(formData.get("followUp") ?? "");
  const resubmission = formData.get("resubmission") === "on";
  const destination = `/mentor/evaluations/${submissionId}`;

  if (!submissionId) back("/mentor/evaluations", "Missing submission.");
  if (!category) back(destination, "Choose the assessment type.");
  if (!(overall >= 1 && overall <= 10)) back(destination, "Overall rating must be between 1 and 10.");
  if (summary.length < 20) back(destination, "Write at least a short detailed feedback summary.");

  const supabase = await createClient();
  const { data: submission } = await supabase
    .from("submissions")
    .select("id,student_id,assignment_id,version,assignments(title)")
    .eq("id", submissionId)
    .maybeSingle();
  if (!submission) back("/mentor/evaluations", "Submission not found or not assigned to you.");
  if (!(await mentorHasStudent(mentor.profile.id, submission.student_id)))
    back("/mentor/evaluations", "Submission not found or not assigned to you.");

  const { data: criteria } = await supabase
    .from("evaluation_criteria")
    .select("id,key")
    .eq("category", category);

  const scores = ((criteria ?? []) as { id: string; key: string }[])
    .map((criterion) => ({
      criterion_id: criterion.id,
      score: Number(formData.get(`score-${criterion.id}`) ?? 0),
      remarks: String(formData.get(`remarks-${criterion.id}`) ?? "").trim() || null,
    }))
    .filter((row) => row.score >= 1 && row.score <= 5);

  if (!scores.length) back(destination, "Score at least one criterion.");

  const { data: evaluation, error } = await supabase
    .from("evaluations")
    .upsert(
      {
        submission_id: submissionId,
        mentor_id: mentor.profile.id,
        overall_rating: overall,
        summary,
        strengths: strengths || null,
        improvements: improvements || null,
        next_activities: nextActivities || null,
        follow_up_date: followUp || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "submission_id" },
    )
    .select("id")
    .single();

  if (error || !evaluation) back(destination, "Evaluation could not be saved.");

  await supabase.from("evaluation_scores").delete().eq("evaluation_id", evaluation.id);
  const { error: scoreError } = await supabase
    .from("evaluation_scores")
    .insert(scores.map((row) => ({ ...row, evaluation_id: evaluation.id })));
  if (scoreError) back(destination, "Scores could not be saved.");

  await supabase
    .from("submissions")
    .update({ status: "evaluated", resubmission_allowed: resubmission })
    .eq("id", submissionId);

  const { data: student } = await supabase
    .from("students")
    .select("user_id,full_name")
    .eq("id", submission.student_id)
    .maybeSingle();

  if (student) {
    await notify({
      userId: student.user_id,
      kind: "evaluation",
      title: "Your mentor published feedback",
      body: `Evaluation ready for "${(submission.assignments as unknown as { title?: string } | null)?.title ?? "your assignment"}".`,
      href: `/mentorship/assignments/${submission.assignment_id}`,
    });
  }

  revalidatePath("/mentor/evaluations");
  revalidatePath(destination);
  revalidatePath("/mentorship/performance");
  redirect(`${destination}?saved=1`);
}

export async function createSession(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");
  if (mentor.profile.status !== "approved") back("/mentor", "Your mentor account is not approved yet.");

  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "one_to_one");
  const startsAt = String(formData.get("startsAt") ?? "");
  const endsAt = String(formData.get("endsAt") ?? "");
  const meetingLink = String(formData.get("meetingLink") ?? "").trim();
  const studentIds = formData.getAll("students").map(String).filter(Boolean);

  if (title.length < 3) back("/mentor/sessions", "Give the session a title.");
  if (!startsAt || !endsAt) back("/mentor/sessions", "Choose a start and end time.");
  if (istInputToIso(endsAt) <= istInputToIso(startsAt)) back("/mentor/sessions", "The end time must be after the start.");
  if (studentIds.length === 0) back("/mentor/sessions", "Select at least one student.");
  if (meetingLink && !/^https?:\/\//i.test(meetingLink))
    back("/mentor/sessions", "Meeting links must start with http:// or https://.");

  const supabase = await createClient();
  const { data: session, error } = await supabase
    .from("sessions")
    .insert({
      mentor_id: mentor.profile.id,
      title,
      session_type: type,
      starts_at: istInputToIso(startsAt),
      ends_at: istInputToIso(endsAt),
      meeting_link: meetingLink || null,
      status: "scheduled",
      created_by: mentor.userId,
    })
    .select("id")
    .single();
  if (error || !session) back("/mentor/sessions", "Session could not be created.");

  await supabase
    .from("session_participants")
    .insert(studentIds.map((studentId) => ({ session_id: session.id, student_id: studentId })));

  const { data: students } = await supabase
    .from("students")
    .select("id,user_id")
    .in("id", studentIds);

  await notify(
    ((students ?? []) as { id: string; user_id: string }[]).map((student) => ({
      userId: student.user_id,
      kind: "session" as const,
      title: "Session scheduled",
      body: `${title} — ${formatDateTime(istInputToIso(startsAt))} IST`,
      href: "/mentorship/sessions",
    })),
  );

  revalidatePath("/mentor/sessions");
  revalidatePath("/mentorship/sessions");
  redirect("/mentor/sessions?created=1");
}

export async function updateSession(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");

  const sessionId = String(formData.get("sessionId") ?? "");
  const action = String(formData.get("action") ?? "");
  const summary = String(formData.get("summary") ?? "").trim();

  const supabase = await createClient();
  if (action === "cancel") {
    await supabase.from("sessions").update({ status: "cancelled" }).eq("id", sessionId).eq("mentor_id", mentor.profile.id);
  } else if (action === "complete") {
    await supabase
      .from("sessions")
      .update({ status: "completed", summary: summary || null })
      .eq("id", sessionId)
      .eq("mentor_id", mentor.profile.id);
  }

  revalidatePath("/mentor/sessions");
  revalidatePath("/mentorship/sessions");
  redirect("/mentor/sessions");
}

export async function markAttendance(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");

  const sessionId = String(formData.get("sessionId") ?? "");
  const studentId = String(formData.get("studentId") ?? "");
  const attendance = String(formData.get("attendance") ?? "pending");

  const supabase = await createClient();
  await supabase
    .from("session_participants")
    .update({ attendance, marked_at: new Date().toISOString() })
    .eq("session_id", sessionId)
    .eq("student_id", studentId);

  revalidatePath(`/mentor/sessions/${sessionId}`);
  redirect(`/mentor/sessions/${sessionId}`);
}

export async function decideSessionRequest(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");

  const requestId = String(formData.get("requestId") ?? "");
  const decision = String(formData.get("decision") ?? "");

  const supabase = await createClient();
  const { data: request } = await supabase
    .from("session_requests")
    .select("id,student_id,topic,preferred_at,status")
    .eq("id", requestId)
    .maybeSingle();
  if (!request || request.status !== "pending") back("/mentor/sessions", "Request is no longer pending.");

  await supabase
    .from("session_requests")
    .update({
      status: decision === "approve" ? "approved" : "declined",
      mentor_id: mentor.profile.id,
      decided_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  const { data: student } = await supabase
    .from("students")
    .select("user_id")
    .eq("id", request.student_id)
    .maybeSingle();

  if (student) {
    await notify({
      userId: student.user_id,
      kind: "session",
      title: decision === "approve" ? "Session request approved" : "Session request declined",
      body:
        decision === "approve"
          ? `Your mentor approved "${request.topic}". They will share the meeting details.`
          : `Your mentor could not take "${request.topic}". Send a new request with another time.`,
      href: "/mentorship/sessions",
    });
  }

  revalidatePath("/mentor/sessions");
  revalidatePath("/mentorship/sessions");
  redirect("/mentor/sessions");
}

export async function addMentorNote(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");

  const studentId = String(formData.get("studentId") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (note.length < 3) back(`/mentor/students/${studentId}`, "Write a note first.");

  const supabase = await createClient();
  const { error } = await supabase.from("mentor_notes").insert({
    mentor_id: mentor.profile.id,
    student_id: studentId,
    note,
  });
  if (error) back(`/mentor/students/${studentId}`, "Note could not be saved.");

  revalidatePath(`/mentor/students/${studentId}`);
  redirect(`/mentor/students/${studentId}`);
}

export async function mentorReply(formData: FormData) {
  const mentor = await getMentorContext();
  if (!mentor) redirect("/mentor/apply");

  const studentId = String(formData.get("studentId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 2) back(`/mentor/students/${studentId}`, "Write a message before sending.");

  const supabase = await createClient();
  const { error } = await supabase.from("messages").insert({
    student_id: studentId,
    mentor_id: mentor.profile.id,
    sender_id: mentor.userId,
    body,
  });
  if (error) back(`/mentor/students/${studentId}`, "Message could not be sent.");

  const { data: student } = await supabase
    .from("students")
    .select("user_id")
    .eq("id", studentId)
    .maybeSingle();
  if (student) {
    await notify({
      userId: student.user_id,
      kind: "message",
      title: "New message from your mentor",
      body: body.slice(0, 140),
      href: "/mentorship/mentor",
    });
  }

  revalidatePath(`/mentor/students/${studentId}`);
  revalidatePath("/mentorship/mentor");
  redirect(`/mentor/students/${studentId}`);
}
