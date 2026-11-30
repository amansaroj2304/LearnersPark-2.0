import Link from "next/link";
import { Badge, PageHeader, StatCard } from "@/components/admin/ui";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";


export const instant = false;

const sections = [
  { href: "/admin/mentorship/students", label: "Students", text: "Assign mentors, grant programmes and manage account status." },
  { href: "/admin/mentorship/mentors", label: "Mentors", text: "Approve applications, monitor capacity and suspend accounts." },
  { href: "/admin/mentorship/programmes", label: "Programmes", text: "Programme content and announcements." },
  { href: "/admin/mentorship/assignments", label: "Assignments", text: "Create and publish practice assignments." },
  { href: "/admin/mentorship/evaluations", label: "Evaluations", text: "Review mentor feedback and request corrections." },

];

export default async function AdminMentorshipPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const state = await getAdminState();
  const service = getServiceClient();
  if (!service) {
    return (
      <div className="p-8 text-sm text-crimson">
        Database is not configured. Add SUPABASE_SERVICE_ROLE_KEY to the environment.
      </div>
    );
  }

  const [students, mentors, pendingMentors, submissions, pendingSubmissions] = await Promise.all([
    service.from("students").select("id", { count: "exact", head: true }),
    service.from("mentor_profiles").select("id", { count: "exact", head: true }).eq("status", "approved"),
    service.from("mentor_profiles").select("id", { count: "exact", head: true }).eq("status", "pending"),
    service.from("submissions").select("id", { count: "exact", head: true }),
    service.from("submissions").select("id", { count: "exact", head: true }).eq("status", "submitted").eq("is_latest", true),
  ]);

  return (
    <>
      <PageHeader
        title="Mentorship"
        description="Programme operations: students, mentors, content and evaluations. The programme is free for every candidate; payments are paused. Every write action is recorded in the audit log."
        actions={canWrite(state.status === "ok" ? state.role : "read_only") ? undefined : <Badge tone="grey">Read only</Badge>}
      />
      <div className="space-y-6 px-5 py-6 sm:px-8">
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Students" value={students.count ?? 0} hint="Permanent IDs issued" />
          <StatCard label="Approved mentors" value={mentors.count ?? 0} hint={`${pendingMentors.count ?? 0} pending review`} />
          <StatCard label="Submissions" value={submissions.count ?? 0} hint={`${pendingSubmissions.count ?? 0} awaiting feedback`} />
          <StatCard label="Programme access" value="Free" hint="No payments required" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className="rounded-2xl border border-ink/10 bg-white p-5 transition hover:border-crimson/40"
            >
              <p className="text-sm font-bold text-ink">{section.label}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink/55">{section.text}</p>
            </Link>
          ))}
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <p className="text-xs font-bold tracking-[0.12em] text-ink/45 uppercase">Payments</p>
          <p className="mt-2 text-sm font-semibold text-ink">
            <Badge tone="green">Paused — programme free for everyone</Badge>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink/50">
            Every candidate has full access at no cost. Online checkout and subscription billing are
            switched off until the payment flow is introduced separately.
          </p>
        </div>
      </div>
    </>
  );
}
