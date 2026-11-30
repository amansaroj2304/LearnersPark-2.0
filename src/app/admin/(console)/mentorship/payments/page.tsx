import { Badge, DataTable, PageHeader } from "@/components/admin/ui";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { redirect } from "next/navigation";
import { extendSubscription, recordManualPayment, refundPayment } from "@/lib/mentorship/actions/admin";
import { MENTORSHIP_FREE_FOR_ALL } from "@/lib/mentorship/constants";
import { formatDate, formatDateTime, formatInr } from "@/lib/mentorship/constants";

export const instant = false;

const inputClass = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2 text-sm";

type Payment = {
  id: string;
  amount_paise: number;
  status: string;
  provider: string;
  provider_payment_id: string | null;
  notes: string | null;
  created_at: string;
  verified_at: string | null;
  student: { full_name: string; student_id: string } | null;
  program: { name: string } | null;
};

type Subscription = {
  id: string;
  status: string;
  starts_at: string;
  expires_at: string | null;
  source: string;
  student: { full_name: string; student_id: string } | null;
  program: { name: string; tier: string } | null;
};

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  if (MENTORSHIP_FREE_FOR_ALL) redirect("/admin/mentorship");
  const { saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();
  if (!service) return <p className="p-8 text-sm text-crimson">Database is not configured.</p>;

  const [{ data: payments }, { data: subscriptions }, { data: students }, { data: programs }] = await Promise.all([
    service
      .from("payments")
      .select(
        "id,amount_paise,status,provider,provider_payment_id,notes,created_at,verified_at,student:students(full_name,student_id),program:programs(name)",
      )
      .order("created_at", { ascending: false })
      .limit(100),
    service
      .from("subscriptions")
      .select("id,status,starts_at,expires_at,source,student:students(full_name,student_id),program:programs(name,tier)")
      .order("starts_at", { ascending: false })
      .limit(100),
    service.from("students").select("id,full_name,student_id").order("full_name").limit(500),
    service.from("programs").select("id,name,tier,price_paise").eq("is_active", true).order("sort_order"),
  ]);

  const paymentRows = (payments ?? []) as unknown as Payment[];
  const subscriptionRows = (subscriptions ?? []) as unknown as Subscription[];

  return (
    <>
      <PageHeader
        title="Payments and subscriptions"
        description="Online payments activate only after the gateway webhook verifies them. Manual records are attributed to you and audited."
      />
      <div className="space-y-6 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">Saved.</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        {writable && (
          <details className="rounded-2xl border border-ink/10 bg-white p-4">
            <summary className="cursor-pointer text-sm font-bold text-crimson">Record a manual payment</summary>
            <form action={recordManualPayment} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <select name="studentId" className={inputClass} required>
                <option value="">Student…</option>
                {(students ?? []).map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.full_name} · {student.student_id}
                  </option>
                ))}
              </select>
              <select name="programId" className={inputClass} required>
                <option value="">Programme…</option>
                {(programs ?? []).map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.name} · {formatInr(program.price_paise)}
                  </option>
                ))}
              </select>
              <input name="amount" type="number" min={0} step={1} className={inputClass} placeholder="Amount received ₹" required />
              <input name="reference" className={inputClass} placeholder="UPI / bank reference" required />
              <input name="notes" className={`${inputClass} sm:col-span-2`} placeholder="Notes (optional)" />
              <div className="sm:col-span-2 lg:col-span-3">
                <button className="h-9 rounded-lg bg-crimson px-4 text-xs font-bold text-white">Verify and activate</button>
              </div>
            </form>
          </details>
        )}

        <div>
          <h2 className="mb-2 text-sm font-bold text-ink">Payments</h2>
          {paymentRows.length ? (
            <DataTable head={["Date", "Student", "Programme", "Amount", "Provider", "Reference", "Status", writable ? "Action" : ""]}>
              {paymentRows.map((payment) => (
                <tr key={payment.id} className="border-b border-ink/6 align-top last:border-0">
                  <td className="px-4 py-3 text-ink/60">{formatDate(payment.created_at)}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{payment.student?.full_name}</p>
                    <p className="font-mono text-[11px] text-ink/45">{payment.student?.student_id}</p>
                  </td>
                  <td className="px-4 py-3 text-ink/70">{payment.program?.name ?? "—"}</td>
                  <td className="px-4 py-3 tabular-nums text-ink/80">{formatInr(payment.amount_paise)}</td>
                  <td className="px-4 py-3 text-ink/60">{payment.provider}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-ink/45">{payment.provider_payment_id ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Badge tone={payment.status === "paid" ? "green" : payment.status === "failed" ? "red" : payment.status === "refunded" ? "amber" : "grey"}>
                      {payment.status}
                    </Badge>
                    {payment.verified_at && <span className="mt-1 block text-[11px] text-ink/40">{formatDateTime(payment.verified_at)}</span>}
                  </td>
                  <td className="px-4 py-3">
                    {writable && payment.status === "paid" && (
                      <form action={refundPayment}>
                        <input type="hidden" name="paymentId" value={payment.id} />
                        <button className="h-8 rounded-lg border border-crimson/30 px-3 text-xs font-bold text-crimson">Refund</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </DataTable>
          ) : (
            <p className="rounded-2xl border border-dashed border-ink/15 bg-white px-5 py-8 text-center text-sm text-ink/50">
              No payments yet. Configure Razorpay or record a manual payment above.
            </p>
          )}
        </div>

        <div>
          <h2 className="mb-2 text-sm font-bold text-ink">Subscriptions</h2>
          <DataTable head={["Student", "Programme", "Source", "Starts", "Expires", "Status", writable ? "Extend" : ""]}>
            {subscriptionRows.map((subscription) => (
              <tr key={subscription.id} className="border-b border-ink/6 align-top last:border-0">
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink">{subscription.student?.full_name}</p>
                  <p className="font-mono text-[11px] text-ink/45">{subscription.student?.student_id}</p>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={subscription.program?.tier === "premium" ? "amber" : "grey"}>{subscription.program?.name}</Badge>
                </td>
                <td className="px-4 py-3 text-ink/60">{subscription.source}</td>
                <td className="px-4 py-3 text-ink/60">{formatDate(subscription.starts_at)}</td>
                <td className="px-4 py-3 text-ink/60">{subscription.expires_at ? formatDate(subscription.expires_at) : "—"}</td>
                <td className="px-4 py-3">
                  <Badge tone={subscription.status === "active" ? "green" : subscription.status === "expired" ? "grey" : "red"}>
                    {subscription.status}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  {writable && subscription.program?.tier === "premium" && (
                    <form action={extendSubscription} className="flex items-center gap-1">
                      <input type="hidden" name="subscriptionId" value={subscription.id} />
                      <input name="days" type="number" min={1} max={365} defaultValue={30} className="h-8 w-16 rounded-lg border border-ink/15 bg-white px-1.5 text-xs" />
                      <button className="h-8 rounded-lg bg-ink px-2 text-xs font-bold text-white">Add</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </DataTable>
          {!subscriptionRows.length && <p className="text-sm text-ink/50">No subscriptions yet.</p>}
        </div>
      </div>
    </>
  );
}
