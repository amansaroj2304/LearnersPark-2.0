import type { Metadata } from "next";
import { requireStudent } from "@/lib/mentorship/access";
import { createClient } from "@/lib/supabase/server";
import { updateStudentProfile } from "@/lib/mentorship/actions/profile";
import { ActionLink, Field, PageTitle, Panel, Pill, StatusPill, inputClass, submitClass } from "@/components/mentorship/ui";
import { ENTRY_TYPES, EXAMS, MENTORSHIP_PREFS, formatDate, formatInr } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = { title: "Account and plan | Learners Park", robots: { index: false } };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const context = await requireStudent();
  const { saved, error } = await searchParams;
  const supabase = await createClient();

  const [{ data: subscriptions }, { data: payments }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("id,status,starts_at,expires_at,source,program:programs(name,tier,price_paise)")
      .eq("student_id", context.student.id)
      .order("starts_at", { ascending: false }),
    supabase
      .from("payments")
      .select("id,amount_paise,status,provider,created_at,program:programs(name)")
      .eq("student_id", context.student.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow="Account"
        title="Your profile and plan"
        description="One permanent student identity. Upgrading adds a subscription to this account — it never creates a second profile."
        action={<ActionLink href="/mentorship/plans">Plans and upgrade</ActionLink>}
      />

      {saved && (
        <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">
          Profile saved.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel title="Profile">
          <form action={updateStudentProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Student ID">
                <input readOnly value={context.student.student_id} className={`${inputClass} bg-ink/5 font-mono`} />
              </Field>
              <Field label="Email">
                <input readOnly value={context.student.email} className={`${inputClass} bg-ink/5`} />
              </Field>
              <Field label="Full name">
                <input name="fullName" defaultValue={context.student.full_name} className={inputClass} required />
              </Field>
              <Field label="Mobile">
                <input name="mobile" inputMode="numeric" maxLength={10} defaultValue={context.student.mobile ?? ""} className={inputClass} required />
              </Field>
              <Field label="Entry type">
                <select name="entryType" defaultValue={context.student.entry_type ?? ""} className={inputClass}>
                  <option value="">Not set</option>
                  {ENTRY_TYPES.map((entry) => (
                    <option key={entry} value={entry}>
                      {entry}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Examination">
                <select name="exam" defaultValue={context.student.exam ?? ""} className={inputClass}>
                  <option value="">Not set</option>
                  {EXAMS.map((exam) => (
                    <option key={exam} value={exam}>
                      {exam}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Previous attempts">
                <input name="attempts" type="number" min={0} max={10} defaultValue={context.student.attempts} className={inputClass} />
              </Field>
              <Field label="Target SSB date">
                <input name="targetDate" type="date" defaultValue={context.student.target_date ?? ""} className={inputClass} />
              </Field>
              <Field label="Mentorship focus" className="sm:col-span-2">
                <select name="preference" defaultValue={context.student.mentorship_pref ?? ""} className={inputClass}>
                  <option value="">No preference</option>
                  {MENTORSHIP_PREFS.map((pref) => (
                    <option key={pref} value={pref}>
                      {pref}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="flex justify-end">
              <button type="submit" className={submitClass}>
                Save profile
              </button>
            </div>
          </form>
        </Panel>

        <div className="space-y-6">
          <Panel title="Current plan">
            <div className="rounded-2xl bg-ink p-5 text-white">
              <p className="text-[11px] font-bold tracking-[0.16em] text-gold uppercase">Active programme</p>
              <p className="mt-1 text-2xl font-extrabold">{context.plan.program?.name ?? "Free mentorship"}</p>
              <p className="mt-1 text-sm text-white/60">
                {context.plan.tier === "premium"
                  ? context.plan.expiresAt
                    ? `Premium access until ${formatDate(context.plan.expiresAt)}`
                    : "Premium access without an expiry date"
                  : "Foundation access, always available"}
              </p>
              {context.plan.tier === "premium" && (
                <p className="mt-3 text-xs text-white/45">
                  When premium expires, your account, submissions and evaluations stay available —
                  premium-only content becomes read-only.
                </p>
              )}
            </div>
            {context.plan.tier === "free" && (
              <ActionLink href="/mentorship/plans" className="mt-4 w-full">
                Upgrade to premium
              </ActionLink>
            )}
          </Panel>

          <Panel title="Subscription history">
            {subscriptions?.length ? (
              <ul className="divide-y divide-ink/8">
                {(subscriptions as unknown as {
                  id: string;
                  status: string;
                  starts_at: string;
                  expires_at: string | null;
                  source: string;
                  program: { name: string; tier: string; price_paise: number } | null;
                }[]).map((subscription) => (
                  <li key={subscription.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{subscription.program?.name}</p>
                      <StatusPill status={subscription.status} />
                    </div>
                    <p className="mt-1 text-xs text-ink/50">
                      {formatDate(subscription.starts_at)} → {subscription.expires_at ? formatDate(subscription.expires_at) : "no expiry"} ·{" "}
                      {subscription.source}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink/55">No subscriptions recorded.</p>
            )}
          </Panel>
        </div>
      </div>

      <Panel title="Payment history" description="Every payment is verified by the gateway or the programme team before access is granted.">
        {payments?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs font-bold tracking-[0.08em] text-ink/45 uppercase">
                  <th className="py-2">Date</th>
                  <th className="py-2">Programme</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Provider</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {(payments as unknown as {
                  id: string;
                  amount_paise: number;
                  status: string;
                  provider: string;
                  created_at: string;
                  program: { name: string } | null;
                }[]).map((payment) => (
                  <tr key={payment.id} className="border-b border-ink/6 last:border-0">
                    <td className="py-2 text-ink/70">{formatDate(payment.created_at)}</td>
                    <td className="py-2 text-ink/80">{payment.program?.name ?? "—"}</td>
                    <td className="py-2 tabular-nums text-ink/80">{formatInr(payment.amount_paise)}</td>
                    <td className="py-2 text-ink/60">{payment.provider}</td>
                    <td className="py-2">
                      <StatusPill status={payment.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-ink/55">No payments yet. The free programme needs no payment.</p>
        )}
      </Panel>

      <Panel title="Data and privacy">
        <p className="text-sm leading-relaxed text-ink/65">
          Psychological responses, recordings and mentor observations are confidential educational
          records. They are visible only to you, your assigned mentor and authorised administrators.
          Deactivating an account does not delete historical records; ask the programme team about
          the retention and deletion process.
        </p>
        <div className="mt-3 flex gap-2">
          <Pill tone="grey">Private submissions</Pill>
          <Pill tone="grey">Signed download links</Pill>
          <Pill tone="grey">Audited admin actions</Pill>
        </div>
      </Panel>
    </div>
  );
}
