import type { Metadata } from "next";
import Link from "next/link";
import { requireStudent } from "@/lib/mentorship/access";
import { getNotifications } from "@/lib/mentorship/queries";
import { markNotificationsRead } from "@/lib/mentorship/actions/student";
import { Empty, PageTitle, Panel, submitClass } from "@/components/mentorship/ui";
import { formatDateTime, titleCase } from "@/lib/mentorship/constants";

export const instant = false;
export const metadata: Metadata = { title: "Notifications | Learners Park", robots: { index: false } };

export default async function NotificationsPage() {
  const context = await requireStudent();
  const notifications = await getNotifications(context.userId);
  const unread = notifications.filter((item) => !item.read_at).length;

  return (
    <div className="space-y-8">
      <PageTitle
        eyebrow="Notifications"
        title="Programme updates"
        description={`${unread} unread update${unread === 1 ? "" : "s"}.`}
        action={
          unread > 0 ? (
            <form action={markNotificationsRead}>
              <button type="submit" className={submitClass}>
                Mark all read
              </button>
            </form>
          ) : undefined
        }
      />

      <Panel>
        {notifications.length ? (
          <ul className="divide-y divide-ink/8">
            {notifications.map((item) => (
              <li key={item.id} className={`py-4 first:pt-0 last:pb-0 ${item.read_at ? "" : "bg-gold/5"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {!item.read_at && <span className="h-2 w-2 rounded-full bg-crimson" />}
                    <p className="font-semibold text-ink">{item.title}</p>
                    <span className="rounded bg-ink/5 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-ink/50 uppercase">
                      {titleCase(item.kind)}
                    </span>
                  </div>
                  <span className="text-xs text-ink/40">{formatDateTime(item.created_at)}</span>
                </div>
                {item.body && <p className="mt-1 text-sm text-ink/65">{item.body}</p>}
                {item.href && (
                  <Link href={item.href} className="mt-2 inline-block text-xs font-bold text-crimson hover:underline">
                    Open →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No notifications yet">
            Assignments, evaluations, sessions and subscription updates will appear here.
          </Empty>
        )}
      </Panel>
    </div>
  );
}
