import Link from "next/link";
import { Badge, DataTable, PageHeader, StatCard } from "@/components/admin/ui";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { formatDate, formatInr } from "@/lib/mentorship/constants";

export const instant = false;

const sections = [
  { href: "/admin/mentorship/students", label: "Students", text: "Assign mentors, grant programmes and manage account status." },
  { href: "/admin/mentorship/mentors", label: "Mentors", text: "Approve applications, monitor capacity and suspend accounts." },
  { href: "/admin/mentorship/programmes", label: "Programmes", text: "Pricing, duration, features and announcements." },
  { href: "/admin/mentorship/assignments", label: "Assignments", text: "Create and publish practice assignments." },
  { href: "/admin/mentorship/evaluations", label: "Evaluations", text: "Review mentor feedback and request corrections." },
  { href: "/admin/mentorship/payments", label: "Payments", text: "Manual payments, subscription extensions and refunds." },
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

  const [students, mentors, pendingMentors, premium, submissions, pendingSubmissions, revenue, { data: recentPayments }] =
    await Promise.all([
      service.from("students").select("id", { count: "exact", head: true }),
      service.from("mentor_profiles").select("id", { count: "exact", head: true }).eq("status", "approved"),
      service.from("mentor_profiles").select("id", { count: "exact", head: true }).eq("status", "pending"),
      service
        .from("subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("status", "active")
        .not("expires_at", "is", null)
        .gte("expires_at", new Date().toISOString()),
      service.from("submissions").select("id", { count: "exact", head: true }),
      service.from("submissions").select("id", { count: "exact", head: true }).eq("status", "submitted").eq("is_latest", true),
      service.from("payments").select("amount_paise").eq("status", "paid"),
      service
        .from("payments")
        .select("id,amount_paise,status,provider,created_at,student:students(full_name,student_id),program:programs(name)")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  const paidTotal = ((revenue.data ?? []) as { amount_paise: number }[]).reduce((sum, row) => sum + row.amount_paise, 0);

  return (
    <>
      <PageHeader
        title="Mentorship"
        description="Programme operations: students, mentors, content, evaluations and payments. Every write action is recorded in the audit log."
        actions={canWrite(state.status === "ok" ? state.role : "read_only") ? undefined : <Badge tone="grey">Read only</Badge>}
      />
      <div className="space-y-6 px-5 py-6 sm:px-8">
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Students" value={students.count ?? 0} hint="Permanent IDs issued" />
          <StatCard label="Active premium" value={premium.count ?? 0} hint="Unexpired subscriptions" />
          <StatCard label="Approved mentors" value={mentors.count ?? 0} hint={`${pendingMentors.count ?? 0} pending review`} />
          <StatCard label="Collected" value={formatInr(paidTotal)} hint="Verified payments" />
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-ink/10 bg-white p-5">
            <p className="text-xs font-bold tracking-[0.12em] text-ink/45 uppercase">Submissions</p>
            <p className="mt-2 text-3xl font-extrabold text-ink tabular-nums">{submissions.count ?? 0}</p>
            <p className="mt-1 text-xs text-ink/50">{pendingSubmissions.count ?? 0} awaiting mentor feedback</p>
          </div>
          <div className="rounded-2xl border border-ink/10 bg-white p-5">
            <p className="text-xs font-bold tracking-[0.12em] text-ink/45 uppercase">Payment gateway</p>
            <p className="mt-2 text-sm font-semibold text-ink">
              {process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? (
                <Badge tone="green">Razorpay configured</Badge>
              ) : (
                <Badge tone="amber">Manual payments only</Badge>
              )}
            </p>
            <p className="mt-1 text-xs text-ink/50">
              Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET to enable online checkout.
            </p>
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-bold text-ink">Recent payments</h2>
          {recentPayments?.length ? (
            <DataTable head={["Date", "Student", "Programme", "Amount", "Provider", "Status"]}>
              {(recentPayments as unknown as {
                id: string;
                amount_paise: number;
                status: string;
                provider: string;
                created_at: string;
                student: { full_name: string; student_id: string } | null;
                program: { name: string } | null;
              }[]).map((payment) => (
                <tr key={payment.id} className="border-b border-ink/6 last:border-0">
                  <td className="px-4 py-3 text-ink/60">{formatDate(payment.created_at)}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-ink">{payment.student?.full_name}</span>
                    <span className="ml-2 font-mono text-[11px] text-ink/40">{payment.student?.student_id}</span>
                  </td>
                  <td className="px-4 py-3 text-ink/70">{payment.program?.name ?? "—"}</td>
                  <td className="px-4 py-3 tabular-nums text-ink/80">{formatInr(payment.amount_paise)}</td>
                  <td className="px-4 py-3 text-ink/60">{payment.provider}</td>
                  <td className="px-4 py-3">
                    <Badge tone={payment.status === "paid" ? "green" : payment.status === "failed" ? "red" : "grey"}>
                      {payment.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </DataTable>
          ) : (
            <p className="rounded-2xl border border-dashed border-ink/15 bg-white px-5 py-8 text-center text-sm text-ink/50">
              No payments recorded yet.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
