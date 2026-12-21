import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, ExternalLink, Pencil, Plus } from "lucide-react";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { ImageUpload } from "@/components/admin/image-upload";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { MENTOR_COLUMNS, inAdminOrder, initials, photoUrl, type ShowcaseMentor } from "@/lib/showcase/types";
import { deleteMentor, moveMentor, saveMentor, setMentorPublished } from "./actions";

export const instant = false;

const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-sm text-ink";
const area = "w-full rounded-lg border border-ink/15 bg-white px-2.5 py-1.5 text-sm text-ink";

function Field({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`space-y-1 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="block text-[11px] font-bold tracking-[0.08em] text-ink/50 uppercase">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-ink/45">{hint}</span>}
    </label>
  );
}

function MentorForm({ mentor }: { mentor?: ShowcaseMentor }) {
  return (
    <div className="grid gap-4 rounded-2xl border border-ink/10 bg-[#f7f8f1] p-4 md:grid-cols-[180px_1fr]">
      <ImageUpload kind="mentors" initialPath={mentor?.photo_path} label="Professional photograph" aspect="aspect-[4/5]" />
      <div className="space-y-3 md:col-span-2">
        <ImageUpload kind="mentors" initialPath={mentor?.ssb_photo_path} label="SSB board photograph (optional)" aspect="aspect-[3/2]" />
        <Field label="SSB photograph caption (optional)">
          <input name="ssbPhotoCaption" maxLength={200} defaultValue={mentor?.ssb_photo_caption ?? ""} className={input} placeholder="At SSB Bhopal, Bangalore and Kolkata" />
        </Field>
      </div>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        {mentor && <input type="hidden" name="id" value={mentor.id} />}
        <Field label="Full name">
          <input name="fullName" required maxLength={80} defaultValue={mentor?.full_name} className={input} />
        </Field>
        <Field label="Designation">
          <input name="designation" maxLength={80} defaultValue={mentor?.designation ?? ""} className={input} placeholder="Mentor — Psychology" />
        </Field>
        <Field label="Profile URL" hint="Leave blank to generate from the name.">
          <input name="slug" maxLength={60} defaultValue={mentor?.slug ?? ""} className={input} placeholder="auto" />
        </Field>
        <Field label="LinkedIn">
          <input name="linkedinUrl" type="url" defaultValue={mentor?.linkedin_url ?? ""} className={input} placeholder="https://" />
        </Field>
        <Field label="Instagram (optional)">
          <input name="instagramUrl" type="url" defaultValue={mentor?.instagram_url ?? ""} className={input} placeholder="https://" />
        </Field>
        <Field label="Website (optional)">
          <input name="websiteUrl" type="url" defaultValue={mentor?.website_url ?? ""} className={input} placeholder="https://" />
        </Field>
        <Field label="Qualifications" hint="One per line or comma separated." wide>
          <textarea name="qualifications" rows={2} maxLength={400} defaultValue={(mentor?.qualifications ?? []).join("\n")} className={area} />
        </Field>
        <Field label="Areas of expertise in SSB preparation" hint="One per line or comma separated." wide>
          <textarea name="expertise" rows={2} maxLength={400} defaultValue={(mentor?.expertise ?? []).join("\n")} className={area} placeholder="TAT&#10;Personal interview&#10;Group discussion" />
        </Field>
        <Field label="Professional background and experience" wide>
          <textarea name="background" rows={3} maxLength={1500} defaultValue={mentor?.background ?? ""} className={area} />
        </Field>
        <Field label="Short professional introduction" wide>
          <textarea name="intro" rows={3} maxLength={800} defaultValue={mentor?.intro ?? ""} className={area} />
        </Field>
        <div className="flex flex-col justify-end gap-2 text-sm sm:col-span-2 sm:flex-row sm:items-center sm:gap-5">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="isPublished" defaultChecked={mentor?.is_published ?? false} className="h-4 w-4 accent-[#6b0812]" />
            Show on the homepage
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="isGuest" defaultChecked={mentor?.is_guest ?? false} className="h-4 w-4 accent-[#6b0812]" />
            Distinguished guest (shown in the guest strip)
          </label>
          <button className="h-10 rounded-lg bg-crimson px-5 text-sm font-bold text-white hover:bg-crimson-shape disabled:opacity-60">
            {mentor ? "Save changes" : "Add mentor"}
          </button>
        </div>
      </fieldset>
    </div>
  );
}

export default async function AdminShowcaseMentorsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();
  if (!service) return <p className="p-8 text-sm text-crimson">Database is not configured.</p>;

  const { data, error: queryError } = await service
    .from("showcase_mentors")
    .select(MENTOR_COLUMNS)
    .order("is_sample")
    .order("sort_order")
    .limit(500);
  const mentors = inAdminOrder((data ?? []) as ShowcaseMentor[]);
  const real = mentors.filter((m) => !m.is_sample);
  const samples = mentors.filter((m) => m.is_sample);
  const live = real.filter((m) => m.is_published);

  return (
    <>
      <PageHeader
        title="Homepage mentors"
        description={`${live.length} live · ${real.length} total. Use authentic mentor photographs supplied or approved by the mentor.`}
        actions={
          <Link href="/#mentors" target="_blank" className="h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold leading-[2.4rem] text-ink hover:bg-ink/5">
            View homepage
          </Link>
        }
      />

      <div className="space-y-6 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">{saved}</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}
        {queryError && (
          <p className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-[#6b520f]">
            The mentors table is not available yet. Run <code className="rounded bg-white/60 px-1">0009_homepage_showcase.sql</code> in the Supabase SQL Editor.
          </p>
        )}

        {writable && (
          <details open={real.length === 0}>
            <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-bold text-white hover:bg-ink/90 [&::-webkit-details-marker]:hidden">
              <Plus className="h-4 w-4" />
              Add a mentor profile
            </summary>
            <form action={saveMentor} className="mt-3">
              <MentorForm />
            </form>
          </details>
        )}

        {real.length === 0 && (
          <EmptyState
            title="No mentor profiles yet"
            description="Add authentic mentor profiles. The homepage mentors section stays hidden until at least one profile is live."
          />
        )}

        <div className="space-y-3">
          {real.map((mentor, index) => {
            const url = photoUrl(mentor.photo_path);
            return (
              <article key={mentor.id} className="rounded-2xl border border-ink/10 bg-white p-4">
                <div className="flex flex-wrap items-start gap-4">
                  <div className="flex h-16 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink text-sm font-bold text-gold">
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- storage image, fixed size
                      <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      initials(mentor.full_name)
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-ink">{mentor.full_name}</h2>
                      <Badge tone={mentor.is_published ? "green" : "grey"}>{mentor.is_published ? "Live" : "Draft"}</Badge>
                      {mentor.is_guest && <Badge tone="amber">Guest</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm text-crimson">{mentor.designation || "—"}</p>
                    <p className="mt-0.5 text-xs text-ink/55">{(mentor.expertise ?? []).join(" · ") || "No expertise listed"}</p>
                  </div>
                  {writable && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <form action={moveMentor}>
                        <input type="hidden" name="id" value={mentor.id} />
                        <input type="hidden" name="direction" value="up" />
                        <button disabled={index === 0} aria-label={`Move ${mentor.full_name} up`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5 disabled:opacity-30">
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form action={moveMentor}>
                        <input type="hidden" name="id" value={mentor.id} />
                        <input type="hidden" name="direction" value="down" />
                        <button disabled={index === real.length - 1} aria-label={`Move ${mentor.full_name} down`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5 disabled:opacity-30">
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form action={setMentorPublished}>
                        <input type="hidden" name="id" value={mentor.id} />
                        <input type="hidden" name="publish" value={mentor.is_published ? "false" : "true"} />
                        <button className="flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 px-2.5 text-xs font-bold text-ink hover:bg-ink/5">
                          {mentor.is_published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {mentor.is_published ? "Unpublish" : "Publish"}
                        </button>
                      </form>
                      {mentor.is_published && (
                        <Link href={`/mentors/${mentor.slug}`} target="_blank" aria-label={`Open ${mentor.full_name}'s public profile`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      <form action={deleteMentor}>
                        <input type="hidden" name="id" value={mentor.id} />
                        <ConfirmSubmit message={`Delete ${mentor.full_name}'s profile? This cannot be undone.`} className="h-8 rounded-lg border border-crimson/30 px-2.5 text-xs font-bold text-crimson hover:bg-crimson/5">
                          Delete
                        </ConfirmSubmit>
                      </form>
                    </div>
                  )}
                </div>

                {writable && (
                  <details className="mt-3 border-t border-ink/8 pt-3">
                    <summary className="flex w-fit cursor-pointer items-center gap-1.5 text-xs font-bold text-crimson [&::-webkit-details-marker]:hidden">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit profile
                    </summary>
                    <form action={saveMentor} className="mt-3">
                      <MentorForm mentor={mentor} />
                    </form>
                  </details>
                )}
              </article>
            );
          })}
        </div>

        {samples.length > 0 && (
          <section className="rounded-2xl border border-dashed border-gold/60 bg-gold/8 p-4">
            <h2 className="text-sm font-bold text-[#6b520f]">Sample placeholders (admin preview only)</h2>
            <p className="mt-1 text-xs text-[#6b520f]/80">These never appear on the public homepage.</p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {samples.map((m) => (
                <li key={m.id} className="rounded-xl border border-gold/30 bg-white p-3">
                  <p className="text-[11px] font-bold tracking-[0.08em] text-gold uppercase">Sample</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{m.full_name}</p>
                  <p className="text-xs text-ink/55">{m.designation}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
