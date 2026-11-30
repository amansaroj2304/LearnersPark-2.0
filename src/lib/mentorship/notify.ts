import { getServiceClient } from "@/lib/supabase/service";

export type NotificationKind =
  | "assignment"
  | "submission"
  | "evaluation"
  | "mentor"
  | "session"
  | "subscription"
  | "message"
  | "announcement"
  | "welcome";

type NotifyInput = {
  userId: string;
  kind: NotificationKind;
  title: string;
  body?: string;
  href?: string;
};

/**
 * In-app notification. Uses the service client because recipients are other
 * users (a mentor notifying a student, an admin notifying a batch). Server-only.
 */
export async function notify(input: NotifyInput | NotifyInput[]) {
  const service = getServiceClient();
  if (!service) return;
  const rows = (Array.isArray(input) ? input : [input]).map((item) => ({
    user_id: item.userId,
    kind: item.kind,
    title: item.title,
    body: item.body ?? null,
    href: item.href ?? null,
  }));
  if (!rows.length) return;
  const { error } = await service.from("notifications").insert(rows);
  if (error) console.error("notification insert failed", error.message);
}

/** Resolve the auth user ids for a set of student ids. */
export async function userIdsForStudents(studentIds: string[]) {
  const service = getServiceClient();
  if (!service || !studentIds.length) return [] as { studentId: string; userId: string }[];
  const { data } = await service.from("students").select("id,user_id").in("id", studentIds);
  return ((data ?? []) as { id: string; user_id: string }[]).map((row) => ({
    studentId: row.id,
    userId: row.user_id,
  }));
}
