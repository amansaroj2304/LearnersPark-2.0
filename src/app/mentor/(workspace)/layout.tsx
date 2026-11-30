import type { Metadata } from "next";
import Link from "next/link";
import { WorkspaceNav, type NavItem } from "@/components/mentorship/workspace-nav";
import { requireMentor } from "@/lib/mentorship/access";

export const metadata: Metadata = {
  title: "Mentor workspace | Learners Park",
  robots: { index: false, follow: false },
};

const items: NavItem[] = [
  { href: "/mentor", label: "Overview", icon: "overview" },
  { href: "/mentor/students", label: "My students", icon: "students" },
  { href: "/mentor/evaluations", label: "Evaluations", icon: "evaluations" },
  { href: "/mentor/sessions", label: "Sessions", icon: "sessions" },
  { href: "/mentor/availability", label: "Availability", icon: "availability" },
  { href: "/mentor/profile", label: "Profile", icon: "profile" },
];

export default async function MentorLayout({ children }: { children: React.ReactNode }) {
  const mentor = await requireMentor();

  return (
    <div className="flex min-h-screen flex-col bg-bg-light md:flex-row">
      <WorkspaceNav
        items={items}
        home="/mentor"
        eyebrow="Learners Park"
        title="Mentor"
        subtitle="Mentor workspace"
        signOutTo="/mentorship"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white px-5 py-3 sm:px-8">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold text-ink">{mentor.profile.full_name}</span>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                mentor.profile.status === "approved"
                  ? "bg-[#2f9e5b]/15 text-[#256e42]"
                  : mentor.profile.status === "pending"
                    ? "bg-gold/20 text-[#7d5f10]"
                    : "bg-crimson/10 text-crimson"
              }`}
            >
              {mentor.profile.status}
            </span>
            <span className="text-xs text-ink/50">
              {mentor.students.active} / {mentor.profile.capacity} mentees
            </span>
          </div>
          <Link href="/mentorship" className="text-xs font-semibold text-ink/60 hover:text-crimson">
            Mentorship home
          </Link>
        </div>
        {mentor.profile.status !== "approved" && (
          <div className="border-b border-gold/40 bg-gold/10 px-5 py-2.5 text-xs text-[#6b5210] sm:px-8">
            {mentor.profile.status === "pending"
              ? "Your mentor application is awaiting review. You can prepare your profile and availability; student assignments and evaluations open after approval."
              : "Your mentor account is suspended. Contact the programme team to resolve this before taking on students."}
          </div>
        )}
        <main className="mx-auto w-full max-w-[1180px] px-5 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
