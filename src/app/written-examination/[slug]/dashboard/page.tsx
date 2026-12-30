import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CalendarClock, GraduationCap, Rocket, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { WorkspaceNav, type NavItem } from "@/components/mentorship/workspace-nav";
import { ActionLink, Empty, PageTitle, Panel, Progress, StatTile } from "@/components/mentorship/ui";
import { ExaminationStatusBadge } from "@/components/exams/status-badge";
import { formatDate } from "@/lib/mentorship/constants";
import { batchDashboardPath, batchPath, formatBatchDate, seatsLeft, type BatchWithSeats } from "@/lib/exams/batches";
import { getBatchesForExam, getMyEnrolmentForExam } from "@/lib/exams/batch-queries";
import { getExaminationBySlug } from "@/lib/exams/queries";
import { bannerAlt, examBanner, moduleLabel, STATUS_LABEL, type Examination } from "@/lib/exams/types";

export const instant = false;
export const metadata: Metadata = { title: "My batch | Written Examination | LearnSSB", robots: { index: false, follow: false } };

type Params = { params: Promise<{ slug: string }>; searchParams: Promise<{ welcome?: string }> };

/** Modules a batch student can expect first, until the admin enables modules. */
const PLANNED_FIRST = ["overview", "syllabus", "study_material", "practice_questions", "mock_tests"];

function navItems(exam: Examination): NavItem[] {
  return [
    { href: batchDashboardPath(exam.slug), label: "Overview", icon: "overview" },
    { href: `/written-examination/${exam.slug}`, label: `${exam.abbreviation} page`, icon: "resources" },
    { href: "/mentorship/dashboard", label: "SSB mentorship", icon: "roadmap" },
  ];
}

export default async function BatchDashboard({ params, searchParams }: Params) {
  const { slug } = await params;
  const { welcome } = await searchParams;

  const exam = await getExaminationBySlug(slug);
  if (!exam) notFound();

  const { student, enrolment } = await getMyEnrolmentForExam(slug);
  const path = batchDashboardPath(slug);
  if (!student) redirect(`/login?next=${encodeURIComponent(path)}`);

  // Not registered yet: send the student to an open batch (or the batch list).
  if (!enrolment) {
    const batches = await getBatchesForExam(slug);
    const open = batches.find((b) => b.registration_status === "open");
    redirect(open ? batchPath(slug, open.slug) : `/written-examination/${slug}#batches`);
  }

  const batch = enrolment.batch as BatchWithSeats;
  const left = seatsLeft({ ...batch, registered: 0 });
  const banner = examBanner(exam);
  const modules = exam.enabled_modules.length ? exam.enabled_modules : PLANNED_FIRST;
  const firstName = (student.full_name || enrolment.full_name || "candidate").split(" ")[0];

  return (
    <div className="flex min-h-screen flex-col bg-bg-light md:flex-row">
      <WorkspaceNav
        items={navItems(exam)}
        home={path}
        eyebrow="Learners Park"
        title={`${exam.abbreviation} batch`}
        subtitle="Written examination"
        signOutTo={`/written-examination/${exam.slug}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white px-5 py-3 sm:px-8">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold text-ink">{student.full_name || enrolment.full_name}</span>
            <span className="rounded-md bg-ink/5 px-2 py-0.5 font-mono text-xs text-ink/60">{student.student_id}</span>
            <span className="rounded-md bg-crimson/10 px-2 py-0.5 text-[11px] font-bold text-crimson uppercase">
              {exam.abbreviation} {batch.name}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-ink/55">
            <span className="hidden sm:inline">Exam: {STATUS_LABEL[exam.status]}</span>
            <Link href="/" className="font-semibold text-ink/70 hover:text-crimson">
              Main site
            </Link>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1180px] px-5 py-8 sm:px-8">
          <div className="space-y-8">
            {welcome && (
              <p className="rounded-2xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-5 py-4 text-sm font-semibold text-[#256e42]">
                You are registered for {exam.abbreviation} {batch.name}. Welcome aboard.
              </p>
            )}

            <PageTitle
              eyebrow={`Welcome, ${firstName}`}
              title="Your written examination dashboard"
              description={`${exam.full_name} · ${batch.name} batch · registered ${formatDate(enrolment.enrolled_at)}`}
              action={<ActionLink href={`/written-examination/${exam.slug}`}>Examination page</ActionLink>}
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile label="My batch" value={batch.name} hint={`${exam.abbreviation} written examination`} />
              <StatTile label="Exam status" value={STATUS_LABEL[exam.status]} hint="Managed by the LearnSSB team" />
              <StatTile label="Batch starts" value={formatBatchDate(batch.starts_on) ?? "TBA"} hint="Announced in your batch updates" />
              <StatTile label="Seats" value={left === null ? "Open" : left} hint="Remaining seats in this batch" />
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
              <Panel title="Your preparation" description="Tracks the modules that have been published for your batch.">
                <Progress value={0} label="Published modules completed" />
                <p className="mt-3 text-xs leading-relaxed text-ink/45">
                  Progress counts only real published work. It stays at 0% until the first {exam.abbreviation} module opens
                  for your batch.
                </p>
                <div className="mt-6 overflow-hidden rounded-2xl border border-ink/10 bg-ink text-white">
                  {banner && (
                    <div className="relative aspect-[21/7]">
                      <Image src={banner} alt={bannerAlt(exam)} fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover opacity-80" />
                      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <ExaminationStatusBadge status={exam.status} />
                      <span className="text-xs text-white/60">{exam.full_name}</span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-white/70">
                      The foundation of your defence journey is coming soon. As a {batch.name} member you get the first
                      access as soon as each resource is published and verified.
                    </p>
                  </div>
                </div>
              </Panel>

              <Panel title="My registration">
                <dl className="space-y-3 text-sm">
                  {[
                    ["Batch", batch.name],
                    ["Examination", exam.abbreviation],
                    ["Student ID", student.student_id],
                    ["Name", enrolment.full_name],
                    ["Email", student.email],
                    ["Mobile", enrolment.mobile ?? "—"],
                    ["Registered on", formatDate(enrolment.enrolled_at)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4 border-b border-ink/5 pb-3 last:border-0 last:pb-0">
                      <dt className="text-ink/50">{label}</dt>
                      <dd className="text-right font-semibold text-ink break-all">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-xs leading-relaxed text-ink/45">
                  Your account is shared with SSB mentorship and practice tests. Update details from{" "}
                  <Link href="/mentorship/account" className="font-semibold text-crimson hover:underline">
                    Account &amp; plan
                  </Link>
                  .
                </p>
              </Panel>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Panel title="What is coming for your batch">
                <ul className="divide-y divide-ink/8">
                  {modules.map((id) => (
                    <li key={id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="text-sm font-semibold text-ink">{moduleLabel(id)}</span>
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-gold/15 px-2 py-0.5 text-[11px] font-bold text-[#7a5c10] uppercase">
                        <Sparkles className="h-3 w-3" aria-hidden="true" /> Coming soon
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>

              <div className="space-y-6">
                <Panel title="Announcements">
                  <Empty title="No announcements yet">
                    Batch updates, session timings and the start date will appear here.
                  </Empty>
                </Panel>
                <Panel title="Meanwhile">
                  <ul className="grid gap-3">
                    <li>
                      <Link href="/ssb" className="flex items-center gap-3 rounded-xl border border-ink/10 p-4 hover:bg-ink/[0.03]">
                        <ShieldCheck className="h-5 w-5 text-crimson" aria-hidden="true" />
                        <span>
                          <span className="block text-sm font-bold text-ink">Prepare for the SSB interview</span>
                          <span className="block text-xs text-ink/55">All 17 practice modules are live</span>
                        </span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/mentorship/dashboard" className="flex items-center gap-3 rounded-xl border border-ink/10 p-4 hover:bg-ink/[0.03]">
                        <UserRound className="h-5 w-5 text-crimson" aria-hidden="true" />
                        <span>
                          <span className="block text-sm font-bold text-ink">Mentorship programme</span>
                          <span className="block text-xs text-ink/55">Free roadmap and mentor support</span>
                        </span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/dossier" className="flex items-center gap-3 rounded-xl border border-ink/10 p-4 hover:bg-ink/[0.03]">
                        <CalendarClock className="h-5 w-5 text-crimson" aria-hidden="true" />
                        <span>
                          <span className="block text-sm font-bold text-ink">Daily drills</span>
                          <span className="block text-xs text-ink/55">A short practice set every day</span>
                        </span>
                      </Link>
                    </li>
                  </ul>
                </Panel>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-white px-6 py-5">
              <div className="flex items-start gap-3">
                <GraduationCap className="mt-0.5 h-5 w-5 text-olive-deep" aria-hidden="true" />
                <p className="max-w-2xl text-xs leading-relaxed text-ink/55">
                  Syllabus, eligibility and pattern details are published only after verification against the official
                  notification. Registering for a batch does not guarantee eligibility for the examination.
                </p>
              </div>
              <Link href="/terms" className="inline-flex items-center gap-2 text-sm font-bold text-crimson hover:underline">
                <Rocket className="h-4 w-4" aria-hidden="true" /> Terms of service
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
