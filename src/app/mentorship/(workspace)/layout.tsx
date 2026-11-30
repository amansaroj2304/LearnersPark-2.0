import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { WorkspaceNav, type NavItem } from "@/components/mentorship/workspace-nav";
import { requireStudent } from "@/lib/mentorship/access";
import { getUnreadCount } from "@/lib/mentorship/queries";
import { formatDate } from "@/lib/mentorship/constants";

export const metadata: Metadata = {
  title: "My mentorship | Learners Park",
  robots: { index: false, follow: false },
};

const items: NavItem[] = [
  { href: "/mentorship/dashboard", label: "Overview", icon: "overview" },
  { href: "/mentorship/roadmap", label: "Roadmap", icon: "roadmap" },
  { href: "/mentorship/assignments", label: "Assignments", icon: "assignments" },
  { href: "/mentorship/mentor", label: "My mentor", icon: "mentor" },
  { href: "/mentorship/sessions", label: "Sessions", icon: "sessions" },
  { href: "/mentorship/performance", label: "Performance", icon: "performance" },
  { href: "/mentorship/notifications", label: "Notifications", icon: "notifications" },
  { href: "/mentorship/account", label: "Account & plan", icon: "account" },
];

export default async function StudentWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const context = await requireStudent();
  if (!context.onboarded) redirect("/mentorship/onboarding");

  const unread = await getUnreadCount(context.userId);
  const nav = items.map((item) =>
    item.icon === "notifications" ? { ...item, badge: unread } : item,
  );

  return (
    <div className="flex min-h-screen flex-col bg-bg-light md:flex-row">
      <WorkspaceNav
        items={nav}
        home="/mentorship/dashboard"
        eyebrow="Learners Park"
        title="Mentorship"
        subtitle="Student workspace"
        unread={unread}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white px-5 py-3 sm:px-8">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold text-ink">{context.student.full_name || "Student"}</span>
            <span className="rounded-md bg-ink/5 px-2 py-0.5 font-mono text-xs text-ink/60">
              {context.student.student_id}
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                context.plan.tier === "premium"
                  ? "bg-gold/20 text-[#7d5f10]"
                  : "bg-olive/20 text-olive-deep"
              }`}
            >
              {context.plan.program?.name ?? "Free"}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-ink/55">
            <span>Target SSB: {formatDate(context.student.target_date)}</span>
            <Link href="/" className="font-semibold text-ink/70 hover:text-crimson">
              Main site
            </Link>
          </div>
        </div>
        <main className="mx-auto w-full max-w-[1180px] px-5 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
