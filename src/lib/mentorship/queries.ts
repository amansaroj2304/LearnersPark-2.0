import { createClient } from "@/lib/supabase/server";
import type { StudentContext } from "@/lib/mentorship/access";

export type AssignmentRow = {
  id: string;
  title: string;
  category: string;
  instructions: string;
  access_tier: "free" | "premium";
  due_at: string | null;
  allow_files: boolean;
  status: string;
  program_id: string | null;
  created_at: string;
};

export type SubmissionRow = {
  id: string;
  version: number;
  status: "submitted" | "evaluated" | "returned";
  content: string | null;
  link_url: string | null;
  submitted_at: string;
  is_latest: boolean;
  resubmission_allowed: boolean;
  submission_files: { id: string; file_name: string; storage_path: string; mime_type: string | null; size_bytes: number | null }[];
  evaluations: EvaluationRow[];
};

/** PostgREST returns a to-one embed (unique FK) as an object, not an array. */
export function toArray<T>(value: T | T[] | null | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export type EvaluationRow = {
  id: string;
  overall_rating: number | null;
  summary: string;
  strengths: string | null;
  improvements: string | null;
  next_activities: string | null;
  follow_up_date: string | null;
  created_at: string;
  mentor: { full_name: string } | null;
  evaluation_scores: { score: number; remarks: string | null; criterion: { label: string; category: string } | null }[];
};

const SUBMISSION_SELECT = `id,version,status,content,link_url,submitted_at,is_latest,resubmission_allowed,
  submission_files(id,file_name,storage_path,mime_type,size_bytes),
  evaluations(id,overall_rating,summary,strengths,improvements,next_activities,follow_up_date,created_at,
    mentor:mentor_profiles(full_name),
    evaluation_scores(score,remarks,criterion:evaluation_criteria(label,category)))`;

export async function getAssignmentsForStudent(studentId: string, premium: boolean) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("assignments")
    .select("id,title,category,instructions,access_tier,due_at,allow_files,status,program_id,created_at")
    .eq("status", "published")
    .or(`student_id.is.null,student_id.eq.${studentId}`)
    .order("due_at", { ascending: true, nullsFirst: false });

  const assignments = ((data ?? []) as AssignmentRow[]).filter(
    (assignment) => premium || assignment.access_tier === "free",
  );

  const { data: submissions } = await supabase
    .from("submissions")
    .select("id,assignment_id,status,version,submitted_at,is_latest,evaluations(id)")
    .eq("student_id", studentId)
    .eq("is_latest", true);

  const byAssignment = new Map(
    ((submissions ?? []) as { assignment_id: string; status: string; version: number; evaluations: { id: string }[] }[]).map(
      (row) => [row.assignment_id, row],
    ),
  );

  return assignments.map((assignment) => ({
    ...assignment,
    submission: byAssignment.get(assignment.id) ?? null,
  }));
}

export async function getAssignmentDetail(assignmentId: string, studentId: string) {
  const supabase = await createClient();
  const { data: assignment } = await supabase
    .from("assignments")
    .select("id,title,category,instructions,access_tier,due_at,allow_files,status,program_id,resources,created_at")
    .eq("id", assignmentId)
    .maybeSingle();
  if (!assignment) return null;

  const { data: submissions } = await supabase
    .from("submissions")
    .select(SUBMISSION_SELECT)
    .eq("assignment_id", assignmentId)
    .eq("student_id", studentId)
    .order("version", { ascending: false });

  return {
    assignment,
    submissions: ((submissions ?? []) as unknown as SubmissionRow[]).map((submission) => ({
      ...submission,
      submission_files: toArray(submission.submission_files),
      evaluations: toArray(submission.evaluations),
    })),
  };
}

export async function getStudentEvaluations(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("submissions")
    .select(
      `id,version,submitted_at,assignment:assignments(id,title,category),
       evaluations(id,overall_rating,summary,strengths,improvements,next_activities,follow_up_date,created_at,
         mentor:mentor_profiles(full_name),
         evaluation_scores(score,remarks,criterion:evaluation_criteria(label,category)))`,
    )
    .eq("student_id", studentId)
    .order("submitted_at", { ascending: false });
  return ((data ?? []) as unknown as {
    id: string;
    version: number;
    submitted_at: string;
    assignment: { id: string; title: string; category: string } | null;
    evaluations: EvaluationRow | EvaluationRow[] | null;
  }[]).map((row) => ({ ...row, evaluations: toArray(row.evaluations) }));
}

export async function getStudentSessions(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("session_participants")
    .select(
      "attendance,session:sessions(id,title,session_type,starts_at,ends_at,meeting_link,status,summary,mentor:mentor_profiles(full_name))",
    )
    .eq("student_id", studentId)
    .order("session(starts_at)", { ascending: false });
  return (data ?? []) as unknown as {
    attendance: "pending" | "present" | "absent";
    session: {
      id: string;
      title: string;
      session_type: string;
      starts_at: string;
      ends_at: string;
      meeting_link: string | null;
      status: string;
      summary: string | null;
      mentor: { full_name: string } | null;
    } | null;
  }[];
}

export async function getMessages(studentId: string, mentorId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("messages")
    .select("id,sender_id,body,created_at,read_at")
    .eq("student_id", studentId)
    .eq("mentor_id", mentorId)
    .order("created_at", { ascending: true })
    .limit(200);
  return (data ?? []) as { id: string; sender_id: string; body: string; created_at: string; read_at: string | null }[];
}

export async function getAnnouncements(programIds: string[]) {
  const supabase = await createClient();
  let query = supabase
    .from("announcements")
    .select("id,title,body,created_at,program_id")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(8);
  if (programIds.length) {
    query = query.or(`program_id.is.null,program_id.in.(${programIds.join(",")})`);
  }
  const { data } = await query;
  return (data ?? []) as { id: string; title: string; body: string; created_at: string; program_id: string | null }[];
}

export async function getRoadmapForContext(context: StudentContext) {
  const supabase = await createClient();
  const programId = context.plan.program?.id;
  if (!programId) return { roadmap: null, steps: [], completedAssignmentIds: new Set<string>() };

  const { data: roadmap } = await supabase
    .from("roadmaps")
    .select("id,title,description,program_id")
    .eq("program_id", programId)
    .maybeSingle();
  if (!roadmap) return { roadmap: null, steps: [], completedAssignmentIds: new Set<string>() };

  const { data: steps } = await supabase
    .from("roadmap_steps")
    .select("id,module,title,description,resources,estimated_minutes,position")
    .eq("roadmap_id", roadmap.id)
    .order("position");

  const { data: submissions } = await supabase
    .from("submissions")
    .select("assignment_id,status,assignments!inner(category)")
    .eq("student_id", context.student.id)
    .eq("is_latest", true);

  return {
    roadmap,
    steps: (steps ?? []) as {
      id: string;
      module: string;
      title: string;
      description: string | null;
      resources: { title: string; url: string }[];
      estimated_minutes: number | null;
      position: number;
    }[],
    completedAssignmentIds: new Set(
      ((submissions ?? []) as { assignment_id: string; status: string }[])
        .filter((row) => row.status === "evaluated")
        .map((row) => row.assignment_id),
    ),
  };
}

export async function getUnreadCount(userId: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}

export async function getNotifications(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id,kind,title,body,href,read_at,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(60);
  return (data ?? []) as {
    id: string;
    kind: string;
    title: string;
    body: string | null;
    href: string | null;
    read_at: string | null;
    created_at: string;
  }[];
}

/** Mentor: assigned students with their latest activity. */
export async function getMentorStudents(mentorId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mentor_assignments")
    .select(
      "id,assigned_at,student:students(id,user_id,student_id,full_name,email,mobile,exam,entry_type,attempts,target_date,mentorship_pref,account_status,subscriptions(status,expires_at,program:programs(name,tier)))",
    )
    .eq("mentor_id", mentorId)
    .eq("status", "active")
    .order("assigned_at", { ascending: false });
  return (data ?? []) as unknown as {
    id: string;
    assigned_at: string;
    student: {
      id: string;
      user_id: string;
      student_id: string;
      full_name: string;
      email: string;
      mobile: string | null;
      exam: string | null;
      entry_type: string | null;
      attempts: number;
      target_date: string | null;
      mentorship_pref: string | null;
      account_status: string;
      subscriptions: { status: string; expires_at: string | null; program: { name: string; tier: string } | null }[];
    } | null;
  }[];
}

/** Mentor: the evaluation queue (submitted, not yet evaluated, assigned students only). */
export async function getEvaluationQueue(mentorId: string) {
  const supabase = await createClient();
  const { data: assigned } = await supabase
    .from("mentor_assignments")
    .select("student_id")
    .eq("mentor_id", mentorId)
    .eq("status", "active");
  const studentIds = ((assigned ?? []) as { student_id: string }[]).map((row) => row.student_id);
  if (!studentIds.length) return [];

  const { data } = await supabase
    .from("submissions")
    .select(
      "id,version,status,submitted_at,is_latest,student:students(id,full_name,student_id),assignment:assignments(id,title,category),evaluations(id)",
    )
    .in("student_id", studentIds)
    .eq("is_latest", true)
    .order("submitted_at", { ascending: false })
    .limit(100);

  return ((data ?? []) as unknown as {
    id: string;
    version: number;
    status: string;
    submitted_at: string;
    student: { id: string; full_name: string; student_id: string } | null;
    assignment: { id: string; title: string; category: string } | null;
    evaluations: { id: string } | { id: string }[] | null;
  }[]).map((row) => ({ ...row, evaluations: toArray(row.evaluations) }));
}

/** True when a scheduled session has not finished yet (compared against server time). */
export function isUpcomingSession(
  session: { status: string; starts_at: string; ends_at?: string | null } | null | undefined,
) {
  if (!session || session.status !== "scheduled") return false;
  return new Date(session.ends_at ?? session.starts_at).getTime() >= Date.now();
}
