import Link from "next/link";
import { requireMentor } from "@/lib/mentorship/access";
import { getMentorStudents } from "@/lib/mentorship/queries";
import { Empty, PageTitle, Panel, Pill } from "@/components/mentorship/ui";
import { formatDate, titleCase } from "@/lib/mentorship/constants";

export const instant = false;

export default async function MentorStudentsPage() {
  const mentor = await requireMentor();
  const students = await getMentorStudents(mentor.profile.id);

  return (
    <div className="space-y-6">
      <PageTitle
        eyebrow="Students"
        title="My mentees"
        description="Every candidate is identified by a permanent Learners Park student ID. Assignments are made by the programme team."
      />
      <Panel>
        {students.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs font-bold tracking-[0.08em] text-ink/45 uppercase">
                  <th className="py-2">Candidate</th>
                  <th className="py-2">Student ID</th>
                  <th className="py-2">Exam</th>
                  <th className="py-2">Plan</th>
                  <th className="py-2">Target</th>
                  <th className="py-2">Since</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {students.map((row) => {
                  if (!row.student) return null;
                  const premium = row.student.subscriptions.some(
                    (sub) => sub.program?.tier === "premium" && sub.status === "active",
                  );
                  return (
                    <tr key={row.id} className="border-b border-ink/6 last:border-0">
                      <td className="py-3">
                        <p className="font-semibold text-ink">{row.student.full_name}</p>
                        <p className="text-xs text-ink/50">{row.student.email}</p>
                      </td>
                      <td className="py-3 font-mono text-xs text-ink/60">{row.student.student_id}</td>
                      <td className="py-3 text-ink/70">
                        {row.student.exam ?? "—"}
                        <span className="block text-xs text-ink/45">
                          {titleCase(row.student.entry_type ?? "")} · {row.student.attempts} attempts
                        </span>
                      </td>
                      <td className="py-3">
                        <Pill tone={premium ? "gold" : "grey"}>{premium ? "Premium" : "Free"}</Pill>
                      </td>
                      <td className="py-3 text-ink/70">{formatDate(row.student.target_date)}</td>
                      <td className="py-3 text-ink/70">{formatDate(row.assigned_at)}</td>
                      <td className="py-3 text-right">
                        <Link href={`/mentor/students/${row.student.id}`} className="text-xs font-bold text-crimson">
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No mentees assigned">The programme team will assign students once your account is approved.</Empty>
        )}
      </Panel>
    </div>
  );
}
