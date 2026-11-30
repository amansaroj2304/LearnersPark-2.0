import type { Metadata } from "next";
import { requireStudent } from "@/lib/mentorship/access";
import { getAnnouncements, getMessages } from "@/lib/mentorship/queries";
import { sendMessage } from "@/lib/mentorship/actions/student";
import { ActionLink, Empty, PageTitle, Panel, Pill, submitClass, textareaClass } from "@/components/mentorship/ui";
import { formatDate, formatDateTime } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = { title: "My mentor | Learners Park", robots: { index: false } };

export default async function MyMentorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const context = await requireStudent();
  const { error } = await searchParams;
  const announcements = await getAnnouncements(
    context.subscriptions.map((sub) => sub.program?.id ?? "").filter(Boolean),
  );
  const messages = context.mentor ? await getMessages(context.student.id, context.mentor.mentorId) : [];

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow="My mentor"
        title="Your personal guidance"
        description="Private doubt resolution with your assigned mentor. Only you, your mentor and programme administrators can read this thread."
      />

      {error && (
        <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">
          {error}
        </p>
      )}

      {context.mentor ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Panel title="Assigned mentor">
            <div className="flex items-center gap-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-xl font-extrabold text-gold">
                {context.mentor.fullName.slice(0, 1)}
              </span>
              <div>
                <p className="text-lg font-bold text-ink">{context.mentor.fullName}</p>
                <p className="text-xs text-ink/55">Assigned {formatDate(context.mentor.assignedAt)}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {context.mentor.expertise.map((area) => (
                <Pill key={area} tone="grey">
                  {area}
                </Pill>
              ))}
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              {context.mentor.qualification && (
                <div>
                  <dt className="text-xs font-bold tracking-[0.1em] text-ink/45 uppercase">Qualification</dt>
                  <dd className="mt-0.5 text-ink/75">{context.mentor.qualification}</dd>
                </div>
              )}
              {context.mentor.experience && (
                <div>
                  <dt className="text-xs font-bold tracking-[0.1em] text-ink/45 uppercase">Experience</dt>
                  <dd className="mt-0.5 text-ink/75">{context.mentor.experience}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-bold tracking-[0.1em] text-ink/45 uppercase">About</dt>
                <dd className="mt-0.5 text-ink/75">{context.mentor.bio ?? "—"}</dd>
              </div>
            </dl>
            <div className="mt-5">
              <ActionLink href="/mentorship/sessions" variant="outline" className="w-full">
                Request a session
              </ActionLink>
            </div>
          </Panel>

          <Panel title="Doubt thread" description="Ask a question about any assignment or your preparation.">
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {messages.length ? (
                messages.map((message) => {
                  const mine = message.sender_id === context.userId;
                  return (
                    <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          mine ? "bg-crimson text-white" : "bg-[#f2f2e8] text-ink/80"
                        }`}
                      >
                        <p className="whitespace-pre-line">{message.body}</p>
                        <p className={`mt-1 text-[10px] ${mine ? "text-white/60" : "text-ink/40"}`}>
                          {mine ? "You" : context.mentor?.fullName} · {formatDateTime(message.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <Empty title="No messages yet">Start the conversation with your first question.</Empty>
              )}
            </div>

            <form action={sendMessage} className="mt-4 border-t border-ink/10 pt-4">
              <textarea
                name="body"
                rows={3}
                required
                minLength={2}
                maxLength={4000}
                placeholder="Write your question…"
                className={textareaClass}
              />
              <div className="mt-3 flex justify-end">
                <button type="submit" className={submitClass}>
                  Send to mentor
                </button>
              </div>
            </form>
          </Panel>
        </div>
      ) : (
        <Empty title={context.plan.tier === "premium" ? "Mentor allocation in progress" : "No mentor on the free plan"}>
          {context.plan.tier === "premium"
            ? "The programme team is matching you with a mentor."
            : "Free candidates get the group roadmap, resources and announcements. Premium plans add a dedicated mentor and private doubt resolution."}
          {context.plan.tier === "free" && (
            <div className="mt-4">
              <ActionLink href="/mentorship/plans">Compare premium plans</ActionLink>
            </div>
          )}
        </Empty>
      )}

      <Panel title="Announcements">
        {announcements.length ? (
          <ul className="divide-y divide-ink/8">
            {announcements.map((announcement) => (
              <li key={announcement.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{announcement.title}</p>
                  <span className="text-xs text-ink/40">{formatDate(announcement.created_at)}</span>
                </div>
                <p className="mt-1 text-sm whitespace-pre-line text-ink/60">{announcement.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No announcements">Programme-wide updates will appear here.</Empty>
        )}
      </Panel>
    </div>
  );
}
