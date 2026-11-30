import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MENTORSHIP_FREE_FOR_ALL } from "@/lib/mentorship/constants";

export type StudentProfile = {
  id: string;
  user_id: string;
  student_id: string;
  full_name: string;
  email: string;
  mobile: string | null;
  account_status: "active" | "inactive" | "suspended";
  entry_type: string | null;
  exam: string | null;
  attempts: number;
  recommended_before: boolean;
  target_date: string | null;
  mentorship_pref: string | null;
  onboarded_at: string | null;
};

export type ProgramRow = {
  id: string;
  slug: string;
  name: string;
  tier: "free" | "premium";
  tagline: string | null;
  description: string | null;
  price_paise: number;
  duration_days: number | null;
  features: string[];
  evaluation_quota: number | null;
  session_quota: number | null;
  mentor_support: boolean;
  is_active: boolean;
  sort_order: number;
};

export type SubscriptionRow = {
  id: string;
  status: "active" | "expired" | "cancelled";
  starts_at: string;
  expires_at: string | null;
  source: "free" | "razorpay" | "manual";
  program: ProgramRow | null;
};

export type AssignedMentor = {
  assignmentId: string;
  assignedAt: string;
  mentorId: string;
  userId: string;
  fullName: string;
  email: string;
  expertise: string[];
  bio: string | null;
  qualification: string | null;
  experience: string | null;
};

export type StudentContext = {
  userId: string;
  email: string;
  student: StudentProfile;
  subscriptions: SubscriptionRow[];
  plan: {
    tier: "free" | "premium";
    program: ProgramRow | null;
    expiresAt: string | null;
  };
  mentor: AssignedMentor | null;
  onboarded: boolean;
};

function isLive(sub: SubscriptionRow) {
  return (
    sub.status === "active" &&
    (!sub.expires_at || new Date(sub.expires_at).getTime() > Date.now())
  );
}

/** Resolves the signed-in student. Cached per request. */
export const getStudentContext = cache(async (): Promise<StudentContext | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: student } = await supabase
    .from("students")
    .select(
      "id,user_id,student_id,full_name,email,mobile,account_status,entry_type,exam,attempts,recommended_before,target_date,mentorship_pref,onboarded_at",
    )
    .eq("user_id", claims.sub)
    .maybeSingle<StudentProfile>();
  if (!student) return null;

  const [{ data: subs }, { data: assignment }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select(
        "id,status,starts_at,expires_at,source,program:programs(id,slug,name,tier,tagline,description,price_paise,duration_days,features,evaluation_quota,session_quota,mentor_support,is_active,sort_order)",
      )
      .eq("student_id", student.id)
      .order("starts_at", { ascending: false }),
    supabase
      .from("mentor_assignments")
      .select(
        "id,assigned_at,mentor:mentor_profiles(id,user_id,full_name,email,expertise,bio,qualification,experience,status)",
      )
      .eq("student_id", student.id)
      .eq("status", "active")
      .maybeSingle<{
        id: string;
        assigned_at: string;
        mentor: {
          id: string;
          user_id: string;
          full_name: string;
          email: string;
          expertise: string[];
          bio: string | null;
          qualification: string | null;
          experience: string | null;
          status: string;
        } | null;
      }>(),
  ]);

  const subscriptions = ((subs ?? []) as unknown as SubscriptionRow[]).filter(isLive);
  const premium = subscriptions
    .filter((sub) => sub.program?.tier === "premium")
    .sort((a, b) => (b.expires_at ?? "").localeCompare(a.expires_at ?? ""))[0];
  const free = subscriptions.find((sub) => sub.program?.tier === "free");
  const active = premium ?? free ?? null;

  const mentor = assignment?.mentor
    ? {
        assignmentId: assignment.id,
        assignedAt: assignment.assigned_at,
        mentorId: assignment.mentor.id,
        userId: assignment.mentor.user_id,
        fullName: assignment.mentor.full_name,
        email: assignment.mentor.email,
        expertise: assignment.mentor.expertise ?? [],
        bio: assignment.mentor.bio,
        qualification: assignment.mentor.qualification,
        experience: assignment.mentor.experience,
      }
    : null;

  return {
    userId: claims.sub,
    email: claims.email ?? student.email,
    student,
    subscriptions,
    plan: {
      // Payments are paused: treat every candidate as fully entitled and show
      // the free programme so no upgrade or payment prompt appears.
      tier: MENTORSHIP_FREE_FOR_ALL || premium ? "premium" : "free",
      program: MENTORSHIP_FREE_FOR_ALL ? (free?.program ?? active?.program ?? null) : (active?.program ?? null),
      expiresAt: MENTORSHIP_FREE_FOR_ALL ? null : (premium?.expires_at ?? null),
    },
    mentor,
    onboarded: Boolean(student.onboarded_at),
  };
});

/** Student pages: requires a session; onboarding is handled by the layout. */
export async function requireStudent(nextPath = "/mentorship/dashboard") {
  const context = await getStudentContext();
  if (!context) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return context;
}

export function isPremium(context: StudentContext) {
  return context.plan.tier === "premium";
}

export type MentorProfile = {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  qualification: string | null;
  experience: string | null;
  expertise: string[];
  bio: string | null;
  capacity: number;
  status: "pending" | "approved" | "suspended";
  approved_at: string | null;
};

export type MentorContext = {
  userId: string;
  email: string;
  profile: MentorProfile;
  students: { total: number; active: number };
};

/** Mentor portal: any mentor row (approved mentors see the workspace). */
export const getMentorContext = cache(async (): Promise<MentorContext | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("mentor_profiles")
    .select(
      "id,user_id,full_name,email,phone,qualification,experience,expertise,bio,capacity,status,approved_at",
    )
    .eq("user_id", claims.sub)
    .maybeSingle<MentorProfile>();
  if (!profile) return null;

  const { count: active } = await supabase
    .from("mentor_assignments")
    .select("id", { count: "exact", head: true })
    .eq("mentor_id", profile.id)
    .eq("status", "active");

  return {
    userId: claims.sub,
    email: claims.email ?? profile.email,
    profile,
    students: { total: active ?? 0, active: active ?? 0 },
  };
});

export async function requireMentor() {
  const context = await getMentorContext();
  if (!context) {
    redirect("/mentor/apply");
  }
  return context;
}

/** True when the mentor has an active assignment for this student id. */
export async function mentorHasStudent(mentorId: string, studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mentor_assignments")
    .select("id")
    .eq("mentor_id", mentorId)
    .eq("student_id", studentId)
    .eq("status", "active")
    .maybeSingle();
  return Boolean(data);
}
