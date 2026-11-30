"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileBarChart,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  LogOut,
  Map,
  MessageSquare,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const icons = {
  overview: LayoutDashboard,
  roadmap: Map,
  assignments: ClipboardList,
  mentor: UserRound,
  sessions: CalendarDays,
  performance: LineChart,
  notifications: Bell,
  account: CreditCard,
  students: Users,
  evaluations: ClipboardCheck,
  messages: MessageSquare,
  availability: CalendarDays,
  profile: Settings,
  resources: BookOpen,
  reports: FileBarChart,
} as const;

export type NavItem = { href: string; label: string; icon: keyof typeof icons; badge?: number };

export function WorkspaceNav({
  items,
  home,
  eyebrow,
  title,
  subtitle,
  signOutTo = "/mentorship",
  unread,
}: {
  items: NavItem[];
  home: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  signOutTo?: string;
  unread?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push(signOutTo);
    router.refresh();
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-white/10 bg-ink text-white md:sticky md:top-0 md:min-h-screen md:w-[252px] md:border-b-0">
      <Link href={home} className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-crimson">
          <GraduationCap className="h-5 w-5 text-white" strokeWidth={2.1} />
        </span>
        <span className="leading-tight">
          <span className="block text-[10px] font-bold tracking-[0.16em] text-gold uppercase">
            {eyebrow}
          </span>
          <span className="block text-sm font-bold">{title}</span>
          <span className="block text-[11px] text-white/45">{subtitle}</span>
        </span>
      </Link>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = icons[item.icon];
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/8 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={2.1} />
              <span className="whitespace-nowrap">{item.label}</span>
              {item.icon === "notifications" && (unread ?? 0) > 0 && (
                <span className="ml-auto rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold text-ink">
                  {unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto hidden border-t border-white/10 px-5 py-4 md:block">
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={2.2} />
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </aside>
  );
}
