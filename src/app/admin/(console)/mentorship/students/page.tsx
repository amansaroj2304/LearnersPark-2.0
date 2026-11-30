import Link from "next/link";
import { Badge, DataTable, EmptyState, PageHeader } from "@/components/admin/ui";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { assignMentor, endMentorAssignment, grantProgramme, setStudentStatus } from "@/lib/mentorship/actions/admin";
import { formatDate } from "@/lib/mentorship/constants";

export const instant = false;

const selectClass = "h-9 rounded-lg border border-ink/15 bg-white px-2 text-xs";
const buttonClass = "h-9 rounded-lg bg-crimson px-3 text-xs font-bold text-white";

type StudentRow = {
  id: string;
  student_id: string;
  full_name: string;
  email: string;
  exam: string | null;
  attempts: number;
  account_status: string;
  onboarded_at: string | null;
  target_date: string | null;
  mentor_assignments: { id: string; status: string; mentor: { id: string; full_name: string } | null }[];
  subscriptions: { id: string; status: string; expires_at: string | null; program: { name: string; tier: string } | null }[];
};

export default async function AdminMentorshipStudents({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; saved?: string; error?: string }>;
}) {
  const { q, saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();
  if (!service) return <p className="p-8 text-sm text-crimson">Database is not configured.</p>;

  let query = service
    .from("students")
    .select(
      "id,student_id,full_name,email,exam,attempts,account_status,onboarded_at,target_date,mentor_assignments(id,status,mentor:mentor_profiles(id,full_name)),subscriptions(id,status,expires_at,program:programs(name,tier))",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (q) query = query.or(`full_name.ilike.%${q}%,student_id.ilike.%${q}%,email.ilike.%${q}%`);

  const [{ data: students }, { data: mentors }, { data: programs }] = await Promise.all([
    query,
    service.from("mentor_profiles").select("id,full_name,capacity,status").eq("status", "approved").order("full_name"),
    service.from("programs").select("id,name,tier").eq("is_active", true).order("sort_order"),
  ]);

  const rows = (students ?? []) as unknown as StudentRow[];

  return (
    <>
      <PageHeader
        title="Mentorship students"
        description={`${rows.length} candidate${rows.length === 1 ? "" : "s"} shown. Assignments, grants and status changes are audited.`}
        actions={
          <form className="flex gap-2">
            <input name="q" defaultValue={q ?? ""} placeholder="Search name, ID, email" className="h-9 w-56 rounded-lg border border-ink/15 bg-white px-3 text-sm" />
            <button className="h-9 rounded-lg bg-ink px-3 text-xs font-bold text-white">Search</button>
          </form>
        }
      />
      <div className="space-y-4 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">Saved.</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        {rows.length ? (
          <DataTable head={["Candidate", "Exam", "Plan", "Mentor", "Status", writable ? "Actions" : ""]}>
            {rows.map((student) => {
              const assignment = student.mentor_assignments.find((row) => row.status === "active");
              const premium = student.subscriptions.find(
                (sub) => sub.status === "active" && sub.program?.tier === "premium" && (!sub.expires_at || new Date(sub.expires_at) > new Date()),
              );
              return (
                <tr key={student.id} className="border-b border-ink/6 align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{student.full_name}</p>
                    <p className="font-mono text-[11px] text-ink/45">{student.student_id}</p>
                    <p className="text-[11px] text-ink/40">{student.email}</p>
                  </td>
                  <td className="px-4 py-3 text-ink/70">
                    {student.exam ?? "—"}
                    <span className="block text-[11px] text-ink/45">{student.attempts} attempts</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={premium ? "amber" : "grey"}>{premium ? premium.program?.name : "Free"}</Badge>
                    {premium?.expires_at && (
                      <span className="mt-1 block text-[11px] text-ink/45">until {formatDate(premium.expires_at)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink/70">
                    {assignment?.mentor ? (
                      <span>
                        {assignment.mentor.full_name}
                        {writable && (
                          <form action={endMentorAssignment} className="mt-1">
                            <input type="hidden" name="studentId" value={student.id} />
                            <button className="text-[11px] font-bold text-crimson">End assignment</button>
                          </form>
                        )}
                      </span>
                    ) : (
                      <span className="text-ink/40">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={student.account_status === "active" ? "green" : student.account_status === "suspended" ? "red" : "grey"}>
                      {student.account_status}
                    </Badge>
                    <span className="mt-1 block text-[11px] text-ink/45">
                      {student.onboarded_at ? "Onboarded" : "Not onboarded"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {writable ? (
                      <details>
                        <summary className="cursor-pointer text-xs font-bold text-crimson">Manage</summary>
                        <div className="mt-2 w-60 space-y-2 rounded-xl border border-ink/10 bg-[#f7f8f1] p-3">
                          <form action={assignMentor} className="flex gap-1">
                            <input type="hidden" name="studentId" value={student.id} />
                            <select name="mentorId" className={selectClass} required>
                              <option value="">Mentor…</option>
                              {(mentors ?? []).map((mentor) => (
                                <option key={mentor.id} value={mentor.id}>
                                  {mentor.full_name}
                                </option>
                              ))}
                            </select>
                            <button className={buttonClass}>Assign</button>
                          </form>
                          <form action={grantProgramme} className="flex gap-1">
                            <input type="hidden" name="studentId" value={student.id} />
                            <select name="programId" className={selectClass} required>
                              <option value="">Programme…</option>
                              {(programs ?? []).map((program) => (
                                <option key={program.id} value={program.id}>
                                  {program.name}
                                </option>
                              ))}
                            </select>
                            <button className={buttonClass}>Grant</button>
                          </form>
                          <form action={setStudentStatus} className="flex gap-1">
                            <input type="hidden" name="studentId" value={student.id} />
                            <select name="status" defaultValue={student.account_status} className={selectClass}>
                              <option value="active">Active</option>
                              <option value="inactive">Inactive</option>
                              <option value="suspended">Suspended</option>
                            </select>
                            <button className="h-9 rounded-lg border border-ink/15 bg-white px-2 text-xs font-bold text-ink/70">Set</button>
                          </form>
                          <Link href="/admin/mentorship/payments" className="block text-[11px] font-semibold text-ink/50 hover:text-crimson">
                            Record a payment →
                          </Link>
                        </div>
                      </details>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </DataTable>
        ) : (
          <EmptyState title="No students found" description="Students appear here after their first Google sign-in creates a permanent profile." />
        )}
      </div>
    </>
  );
}
