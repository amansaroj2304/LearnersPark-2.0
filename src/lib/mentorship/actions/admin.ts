"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServiceClient } from "@/lib/supabase/service";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { notify } from "@/lib/mentorship/notify";

async function requireAdmin() {
  const state = await getAdminState();
  if (state.status !== "ok" || !canWrite(state.role)) {
    redirect("/admin/login");
  }
  const service = getServiceClient();
  if (!service) redirect("/admin/mentorship?error=Database%20is%20not%20configured");
  return { state, service };
}

function back(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

type AuditInput = {
  adminId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
};

async function audit(service: NonNullable<ReturnType<typeof getServiceClient>>, input: AuditInput) {
  await service.from("audit_log").insert({
    admin_id: input.adminId,
    action: input.action,
    target_type: input.targetType ?? null,
    target_id: input.targetId ?? null,
    metadata: input.metadata ?? null,
  });
}

function addDays(base: Date, days: number) {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

export async function assignMentor(formData: FormData) {
  const { state, service } = await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const mentorId = String(formData.get("mentorId") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!studentId || !mentorId) back("/admin/mentorship/students", "Choose a student and a mentor.");

  const [{ data: student }, { data: mentor }] = await Promise.all([
    service.from("students").select("id,user_id,full_name").eq("id", studentId).maybeSingle(),
    service
      .from("mentor_profiles")
      .select("id,user_id,full_name,status,capacity")
      .eq("id", mentorId)
      .maybeSingle(),
  ]);
  if (!student || !mentor) back("/admin/mentorship/students", "Student or mentor not found.");
  if (mentor.status !== "approved") back("/admin/mentorship/students", "Only approved mentors can be assigned.");

  const { count } = await service
    .from("mentor_assignments")
    .select("id", { count: "exact", head: true })
    .eq("mentor_id", mentorId)
    .eq("status", "active");
  if ((count ?? 0) >= mentor.capacity)
    back("/admin/mentorship/students", "This mentor is at capacity. Raise their limit or pick another mentor.");

  await service
    .from("mentor_assignments")
    .update({ status: "ended", ended_at: new Date().toISOString() })
    .eq("student_id", studentId)
    .eq("status", "active");

  const { error } = await service.from("mentor_assignments").insert({
    mentor_id: mentorId,
    student_id: studentId,
    status: "active",
    assigned_by: state.userId,
    note: note || null,
  });
  if (error) back("/admin/mentorship/students", "Assignment could not be saved.");

  await audit(service, {
    adminId: state.userId,
    action: "mentorship.assign_mentor",
    targetType: "student",
    targetId: studentId,
    metadata: { mentorId },
  });

  await notify([
    {
      userId: student.user_id,
      kind: "mentor",
      title: "Your mentor has been assigned",
      body: `${mentor.full_name} will guide your preparation.`,
      href: "/mentorship/mentor",
    },
    {
      userId: mentor.user_id,
      kind: "mentor",
      title: "New student assigned",
      body: `${student.full_name || "A student"} has been added to your group.`,
      href: `/mentor/students/${studentId}`,
    },
  ]);

  revalidatePath("/admin/mentorship/students");
  revalidatePath("/admin/mentorship/mentors");
  redirect("/admin/mentorship/students?saved=1");
}

export async function endMentorAssignment(formData: FormData) {
  const { state, service } = await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  await service
    .from("mentor_assignments")
    .update({ status: "ended", ended_at: new Date().toISOString() })
    .eq("student_id", studentId)
    .eq("status", "active");
  await audit(service, {
    adminId: state.userId,
    action: "mentorship.end_assignment",
    targetType: "student",
    targetId: studentId,
  });
  revalidatePath("/admin/mentorship/students");
  redirect("/admin/mentorship/students?saved=1");
}

export async function setStudentStatus(formData: FormData) {
  const { state, service } = await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["active", "inactive", "suspended"].includes(status))
    back("/admin/mentorship/students", "Unknown status.");

  await service
    .from("students")
    .update({ account_status: status, updated_at: new Date().toISOString() })
    .eq("id", studentId);
  await audit(service, {
    adminId: state.userId,
    action: "mentorship.set_student_status",
    targetType: "student",
    targetId: studentId,
    metadata: { status },
  });
  revalidatePath("/admin/mentorship/students");
  redirect("/admin/mentorship/students?saved=1");
}

/** Grants a programme directly (manual/comped access). Audited. */
export async function grantProgramme(formData: FormData) {
  const { state, service } = await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const programId = String(formData.get("programId") ?? "");
  if (!studentId || !programId) back("/admin/mentorship/students", "Choose a student and programme.");

  const [{ data: student }, { data: program }] = await Promise.all([
    service.from("students").select("id,user_id,full_name").eq("id", studentId).maybeSingle(),
    service.from("programs").select("id,name,tier,duration_days").eq("id", programId).maybeSingle(),
  ]);
  if (!student || !program) back("/admin/mentorship/students", "Student or programme not found.");

  const expiresAt = program.duration_days ? addDays(new Date(), program.duration_days).toISOString() : null;
  const { error } = await service.rpc("activate_subscription", {
    p_student: studentId,
    p_program: programId,
    p_source: "manual",
    p_expires: expiresAt,
  });
  if (error) back("/admin/mentorship/students", "Programme could not be granted.");

  await audit(service, {
    adminId: state.userId,
    action: "mentorship.grant_programme",
    targetType: "student",
    targetId: studentId,
    metadata: { programId, program: program.name },
  });
  await notify({
    userId: student.user_id,
    kind: "subscription",
    title: `${program.name} is active`,
    body: expiresAt ? `Access runs until ${new Date(expiresAt).toLocaleDateString("en-IN")}.` : "Access is open-ended.",
    href: "/mentorship/account",
  });

  revalidatePath("/admin/mentorship/students");
  redirect("/admin/mentorship/students?saved=1");
}

export async function extendSubscription(formData: FormData) {
  const { state, service } = await requireAdmin();
  const subscriptionId = String(formData.get("subscriptionId") ?? "");
  const days = Number(formData.get("days") ?? 30);
  if (!subscriptionId || !(days > 0 && days <= 365)) back("/admin/mentorship/payments", "Enter 1–365 days.");

  const { data: subscription } = await service
    .from("subscriptions")
    .select("id,student_id,expires_at,status,program:programs(name)")
    .eq("id", subscriptionId)
    .maybeSingle();
  if (!subscription) back("/admin/mentorship/payments", "Subscription not found.");

  const base = subscription.expires_at ? new Date(subscription.expires_at) : new Date();
  await service
    .from("subscriptions")
    .update({ expires_at: addDays(base, days).toISOString(), status: "active" })
    .eq("id", subscriptionId);

  const { data: student } = await service
    .from("students")
    .select("user_id")
    .eq("id", subscription.student_id)
    .maybeSingle();
  if (student) {
    await notify({
      userId: student.user_id,
      kind: "subscription",
      title: "Your mentorship access was extended",
      body: `${days} days added to ${(subscription.program as unknown as { name: string } | null)?.name ?? "your programme"}.`,
      href: "/mentorship/account",
    });
  }

  await audit(service, {
    adminId: state.userId,
    action: "mentorship.extend_subscription",
    targetType: "subscription",
    targetId: subscriptionId,
    metadata: { days },
  });
  revalidatePath("/admin/mentorship/payments");
  redirect("/admin/mentorship/payments?saved=1");
}

export async function setMentorStatus(formData: FormData) {
  const { state, service } = await requireAdmin();
  const mentorId = String(formData.get("mentorId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["pending", "approved", "suspended"].includes(status)) back("/admin/mentorship/mentors", "Unknown status.");

  const { data: mentor } = await service
    .from("mentor_profiles")
    .select("id,user_id,full_name")
    .eq("id", mentorId)
    .maybeSingle();
  if (!mentor) back("/admin/mentorship/mentors", "Mentor not found.");

  await service
    .from("mentor_profiles")
    .update({
      status,
      approved_by: status === "approved" ? state.userId : null,
      approved_at: status === "approved" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", mentorId);

  await notify({
    userId: mentor.user_id,
    kind: "mentor",
    title: status === "approved" ? "Mentor account approved" : `Mentor account ${status}`,
    body:
      status === "approved"
        ? "You can now access the mentor workspace and your assigned students."
        : "Contact the programme administrator for details.",
    href: status === "approved" ? "/mentor" : "/mentor/apply",
  });

  await audit(service, {
    adminId: state.userId,
    action: "mentorship.set_mentor_status",
    targetType: "mentor",
    targetId: mentorId,
    metadata: { status },
  });
  revalidatePath("/admin/mentorship/mentors");
  redirect("/admin/mentorship/mentors?saved=1");
}

export async function saveProgramme(formData: FormData) {
  const { state, service } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-");
  const tier = String(formData.get("tier") ?? "premium");
  const price = Math.round(Number(formData.get("price") ?? 0) * 100);
  const duration = Number(formData.get("duration") ?? 0);
  const description = String(formData.get("description") ?? "").trim();
  const features = String(formData.get("features") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (name.length < 3) back("/admin/mentorship/programmes", "Programme name is too short.");
  if (!slug) back("/admin/mentorship/programmes", "Slug is required.");
  if (price < 0) back("/admin/mentorship/programmes", "Price cannot be negative.");

  const payload = {
    slug,
    name,
    tier,
    description: description || null,
    price_paise: tier === "free" ? 0 : price,
    duration_days: duration > 0 ? duration : null,
    features,
    mentor_support: tier === "premium",
    updated_at: new Date().toISOString(),
  };

  const { error } = id
    ? await service.from("programs").update(payload).eq("id", id)
    : await service.from("programs").insert({ ...payload, sort_order: 10 });
  if (error) back("/admin/mentorship/programmes", "Programme could not be saved.");

  await audit(service, {
    adminId: state.userId,
    action: id ? "mentorship.update_programme" : "mentorship.create_programme",
    targetType: "program",
    targetId: id || slug,
    metadata: { name, price, duration },
  });
  revalidatePath("/admin/mentorship/programmes");
  revalidatePath("/mentorship/plans");
  redirect("/admin/mentorship/programmes?saved=1");
}

export async function toggleProgramme(formData: FormData) {
  const { state, service } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "") === "true";
  await service.from("programs").update({ is_active: active }).eq("id", id);
  await audit(service, {
    adminId: state.userId,
    action: "mentorship.toggle_programme",
    targetType: "program",
    targetId: id,
    metadata: { active },
  });
  revalidatePath("/admin/mentorship/programmes");
  redirect("/admin/mentorship/programmes");
}

export async function saveAssignment(formData: FormData) {
  const { state, service } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "foundation");
  const accessTier = String(formData.get("accessTier") ?? "free");
  const programId = String(formData.get("programId") ?? "");
  const instructions = String(formData.get("instructions") ?? "").trim();
  const dueAt = String(formData.get("dueAt") ?? "");
  const publish = formData.get("publish") === "on";

  if (title.length < 3) back("/admin/mentorship/assignments", "Title is too short.");
  if (instructions.length < 10) back("/admin/mentorship/assignments", "Add instructions for the student.");

  const payload = {
    title,
    category,
    access_tier: accessTier,
    program_id: programId || null,
    instructions,
    due_at: dueAt ? new Date(dueAt).toISOString() : null,
    status: publish ? "published" : "draft",
    updated_at: new Date().toISOString(),
  };

  const { data: saved, error } = id
    ? await service.from("assignments").update(payload).eq("id", id).select("id").single()
    : await service.from("assignments").insert({ ...payload, created_by: state.userId }).select("id").single();
  if (error || !saved) back("/admin/mentorship/assignments", "Assignment could not be saved.");

  if (publish) {
    const { data: students } = await service
      .from("students")
      .select("id,user_id,account_status,subscriptions!inner(program_id,status)")
      .eq("account_status", "active")
      .eq("subscriptions.status", "active");
    const recipients = ((students ?? []) as { user_id: string; subscriptions: { program_id: string }[] }[])
      .filter((student) => (programId ? student.subscriptions.some((s) => s.program_id === programId) : true))
      .map((student) => ({
        userId: student.user_id,
        kind: "assignment" as const,
        title: "New assignment published",
        body: title,
        href: `/mentorship/assignments/${saved.id}`,
      }));
    await notify(recipients);
  }

  await audit(service, {
    adminId: state.userId,
    action: id ? "mentorship.update_assignment" : "mentorship.create_assignment",
    targetType: "assignment",
    targetId: saved.id,
    metadata: { title, publish },
  });
  revalidatePath("/admin/mentorship/assignments");
  revalidatePath("/mentorship/assignments");
  redirect("/admin/mentorship/assignments?saved=1");
}

export async function recordManualPayment(formData: FormData) {
  const { state, service } = await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const programId = String(formData.get("programId") ?? "");
  const amountRupees = Number(formData.get("amount") ?? 0);
  const reference = String(formData.get("reference") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  if (!studentId || !programId) back("/admin/mentorship/payments", "Choose a student and programme.");
  if (!(amountRupees >= 0)) back("/admin/mentorship/payments", "Enter a valid amount.");
  if (reference.length < 3) back("/admin/mentorship/payments", "Record the bank/UPI reference for the payment.");

  const [{ data: student }, { data: program }] = await Promise.all([
    service.from("students").select("id,user_id,full_name").eq("id", studentId).maybeSingle(),
    service.from("programs").select("id,name,duration_days").eq("id", programId).maybeSingle(),
  ]);
  if (!student || !program) back("/admin/mentorship/payments", "Student or programme not found.");

  const expiresAt = program.duration_days ? addDays(new Date(), program.duration_days).toISOString() : null;

  const { data: subscriptionId, error: subError } = await service.rpc("activate_subscription", {
    p_student: studentId,
    p_program: programId,
    p_source: "manual",
    p_expires: expiresAt,
  });
  if (subError || !subscriptionId) back("/admin/mentorship/payments", "Subscription could not be created.");

  const { error: paymentError } = await service.from("payments").insert({
    student_id: studentId,
    program_id: programId,
    subscription_id: subscriptionId as string,
    amount_paise: Math.round(amountRupees * 100),
    provider: "manual",
    provider_payment_id: `manual:${reference}`,
    status: "paid",
    notes: notes || null,
    verified_by: state.userId,
    verified_at: new Date().toISOString(),
  });
  if (paymentError) back("/admin/mentorship/payments", "Payment record could not be saved.");

  await audit(service, {
    adminId: state.userId,
    action: "mentorship.manual_payment",
    targetType: "student",
    targetId: studentId,
    metadata: { programId, amountRupees, reference },
  });
  await notify({
    userId: student.user_id,
    kind: "subscription",
    title: `${program.name} activated`,
    body: "Your payment was verified and premium mentorship is now active.",
    href: "/mentorship/account",
  });

  revalidatePath("/admin/mentorship/payments");
  redirect("/admin/mentorship/payments?saved=1");
}

export async function refundPayment(formData: FormData) {
  const { state, service } = await requireAdmin();
  const paymentId = String(formData.get("paymentId") ?? "");
  const { data: payment } = await service
    .from("payments")
    .select("id,student_id,subscription_id,amount_paise,status")
    .eq("id", paymentId)
    .maybeSingle();
  if (!payment || payment.status !== "paid") back("/admin/mentorship/payments", "Payment cannot be refunded.");

  await service
    .from("payments")
    .update({ status: "refunded", updated_at: new Date().toISOString(), verified_by: state.userId })
    .eq("id", paymentId);
  if (payment.subscription_id) {
    await service.from("subscriptions").update({ status: "cancelled" }).eq("id", payment.subscription_id);
  }

  await audit(service, {
    adminId: state.userId,
    action: "mentorship.refund_payment",
    targetType: "payment",
    targetId: paymentId,
    metadata: { amount: payment.amount_paise },
  });
  revalidatePath("/admin/mentorship/payments");
  redirect("/admin/mentorship/payments?saved=1");
}

export async function requestCorrection(formData: FormData) {
  const { state, service } = await requireAdmin();
  const submissionId = String(formData.get("submissionId") ?? "");
  const message = String(formData.get("message") ?? "").trim();

  const { data: submission } = await service
    .from("submissions")
    .select("id,student_id,assignment_id,evaluations(mentor_id,mentor_profiles(user_id))")
    .eq("id", submissionId)
    .maybeSingle();

  const evaluationRow = submission?.evaluations?.[0] as unknown as { mentor_profiles?: { user_id?: string } } | undefined;
  const mentorUserId = evaluationRow?.mentor_profiles?.user_id;
  if (mentorUserId) {
    await notify({
      userId: mentorUserId,
      kind: "evaluation",
      title: "Evaluation correction requested",
      body: message || "An administrator asked you to review this evaluation.",
      href: `/mentor/evaluations/${submissionId}`,
    });
  }

  await audit(service, {
    adminId: state.userId,
    action: "mentorship.request_correction",
    targetType: "submission",
    targetId: submissionId,
    metadata: { message },
  });
  revalidatePath("/admin/mentorship/evaluations");
  redirect("/admin/mentorship/evaluations?saved=1");
}

export async function createAnnouncement(formData: FormData) {
  const { state, service } = await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const programId = String(formData.get("programId") ?? "");
  if (title.length < 3 || body.length < 10)
    back("/admin/mentorship/programmes", "Add a title and announcement text.");

  const { error } = await service.from("announcements").insert({
    title,
    body,
    program_id: programId || null,
    created_by: state.userId,
  });
  if (error) back("/admin/mentorship/programmes", "Announcement could not be published.");

  const { data: students } = await service
    .from("students")
    .select("id,user_id,subscriptions!inner(program_id,status)")
    .eq("account_status", "active")
    .eq("subscriptions.status", "active");
  const recipients = ((students ?? []) as { user_id: string; subscriptions: { program_id: string }[] }[])
    .filter((student) => (programId ? student.subscriptions.some((s) => s.program_id === programId) : true))
    .map((student) => ({
      userId: student.user_id,
      kind: "announcement" as const,
      title,
      body: body.slice(0, 180),
      href: "/mentorship",
    }));
  await notify(recipients);

  await audit(service, {
    adminId: state.userId,
    action: "mentorship.announcement",
    targetType: "announcement",
    targetId: title,
    metadata: { programId },
  });
  revalidatePath("/mentorship");
  redirect("/admin/mentorship/programmes?saved=1");
}
