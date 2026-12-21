import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { ImageUpload } from "@/components/admin/image-upload";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { inAdminOrder, initials, photoUrl, publishStateLabel, STORY_COLUMNS, type SuccessStory } from "@/lib/showcase/types";
import { deleteStory, moveStory, saveStory, setStoryPublished } from "./actions";

export const instant = false;

const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-sm text-ink";
const area = "w-full rounded-lg border border-ink/15 bg-white px-2.5 py-1.5 text-sm text-ink";

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`space-y-1 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="block text-[11px] font-bold tracking-[0.08em] text-ink/50 uppercase">{label}</span>
      {children}
    </label>
  );
}

function StoryForm({ story, disabled }: { story?: SuccessStory; disabled: boolean }) {
  return (
    <fieldset disabled={disabled} className="grid gap-3 rounded-2xl border border-ink/10 bg-[#f7f8f1] p-4 sm:grid-cols-2">
      {story && <input type="hidden" name="id" value={story.id} />}
      <ImageUpload kind="results" initialPath={story?.photo_path} label="Candidate photograph" aspect="aspect-square" />
      <div className="space-y-3">
        <Field label="Candidate name">
          <input name="fullName" required maxLength={80} defaultValue={story?.full_name} className={input} placeholder="As confirmed by the candidate" />
        </Field>
        <Field label="Selection achievement">
          <input name="achievement" required maxLength={160} defaultValue={story?.achievement} className={input} placeholder="Recommended — Indian Army" />
        </Field>
      </div>
      <Field label="Examination">
        <input name="exam" maxLength={40} defaultValue={story?.exam ?? ""} className={input} placeholder="NDA, CDS, AFCAT…" />
      </Field>
      <Field label="Entry / course">
        <input name="entry" maxLength={80} defaultValue={story?.entry ?? ""} className={input} placeholder="NDA entry, Flying branch…" />
      </Field>
      <Field label="Academy / board">
        <input name="academy" maxLength={120} defaultValue={story?.academy ?? ""} className={input} placeholder="National Defence Academy, Khadakwasla" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Year">
          <input name="selectionYear" inputMode="numeric" maxLength={4} defaultValue={story?.selection_year ?? ""} className={input} placeholder="2026" />
        </Field>
        <Field label="Batch">
          <input name="batch" maxLength={60} defaultValue={story?.batch ?? ""} className={input} placeholder="Batch 149" />
        </Field>
      </div>
      <Field label="Testimonial" wide>
        <textarea name="testimonial" rows={3} maxLength={1200} defaultValue={story?.testimonial ?? ""} className={area} placeholder="In the candidate's own words, shared with consent." />
      </Field>
      <Field label="Video testimonial link (optional)">
        <input name="videoUrl" type="url" defaultValue={story?.video_url ?? ""} className={input} placeholder="https://youtu.be/…" />
      </Field>
      <div className="flex flex-col justify-end gap-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="consentObtained" defaultChecked={story?.consent_obtained ?? false} className="h-4 w-4 accent-[#6b0812]" />
          Candidate has given written consent to publish their name, photo and story
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="isPublished" defaultChecked={story?.is_published ?? false} className="h-4 w-4 accent-[#6b0812]" />
          Show on the homepage
        </label>
      </div>
      <div className="sm:col-span-2">
        <button className="h-10 rounded-lg bg-crimson px-5 text-sm font-bold text-white hover:bg-crimson-shape disabled:opacity-60">
          {story ? "Save changes" : "Add story"}
        </button>
      </div>
    </fieldset>
  );
}

export default async function AdminResultsPage({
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
    .from("success_stories")
    .select(STORY_COLUMNS)
    .order("is_sample")
    .order("sort_order")
    .order("created_at", { ascending: false })
    .limit(500);
  const stories = inAdminOrder((data ?? []) as SuccessStory[]);
  const real = stories.filter((s) => !s.is_sample);
  const samples = stories.filter((s) => s.is_sample);
  const live = real.filter((s) => s.is_published && s.consent_obtained);

  return (
    <>
      <PageHeader
        title="Results & success stories"
        description={`${live.length} live · ${real.length} total. A story appears on the homepage only when it is published and consent is recorded.`}
        actions={
          <Link href="/#results" target="_blank" className="h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold leading-[2.4rem] text-ink hover:bg-ink/5">
            View homepage
          </Link>
        }
      />

      <div className="space-y-6 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">{saved}</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}
        {queryError && (
          <p className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-[#6b520f]">
            The results table is not available yet. Run <code className="rounded bg-white/60 px-1">0009_homepage_showcase.sql</code> in the Supabase SQL Editor.
          </p>
        )}

        {writable && (
          <details className="group" open={real.length === 0}>
            <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-bold text-white hover:bg-ink/90 [&::-webkit-details-marker]:hidden">
              <Plus className="h-4 w-4" />
              Add a success story
            </summary>
            <form action={saveStory} className="mt-3">
              <StoryForm disabled={false} />
            </form>
          </details>
        )}

        {real.length === 0 && (
          <EmptyState
            title="No success stories yet"
            description="Add a verified candidate story. The homepage results section stays hidden until at least one story is live."
          />
        )}

        <div className="space-y-3">
          {real.map((story, index) => {
            const label = publishStateLabel(story);
            const url = photoUrl(story.photo_path);
            return (
              <article key={story.id} className="rounded-2xl border border-ink/10 bg-white p-4">
                <div className="flex flex-wrap items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink text-sm font-bold text-gold">
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- storage image, fixed size
                      <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      initials(story.full_name)
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-ink">{story.full_name}</h2>
                      <Badge tone={label === "Live" ? "green" : label.startsWith("Hidden") ? "amber" : "grey"}>{label}</Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-crimson">{story.achievement}</p>
                    <p className="mt-0.5 text-xs text-ink/55">
                      {[story.exam, story.entry, story.academy, story.selection_year ?? story.batch].filter(Boolean).join(" · ") || "No entry details"}
                    </p>
                  </div>
                  {writable && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <form action={moveStory}>
                        <input type="hidden" name="id" value={story.id} />
                        <input type="hidden" name="direction" value="up" />
                        <button disabled={index === 0} aria-label={`Move ${story.full_name} up`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5 disabled:opacity-30">
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form action={moveStory}>
                        <input type="hidden" name="id" value={story.id} />
                        <input type="hidden" name="direction" value="down" />
                        <button disabled={index === real.length - 1} aria-label={`Move ${story.full_name} down`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5 disabled:opacity-30">
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form action={setStoryPublished}>
                        <input type="hidden" name="id" value={story.id} />
                        <input type="hidden" name="publish" value={story.is_published ? "false" : "true"} />
                        <button className="flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 px-2.5 text-xs font-bold text-ink hover:bg-ink/5">
                          {story.is_published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {story.is_published ? "Unpublish" : "Publish"}
                        </button>
                      </form>
                      <form action={deleteStory}>
                        <input type="hidden" name="id" value={story.id} />
                        <ConfirmSubmit message={`Delete the story for ${story.full_name}? This cannot be undone.`} className="h-8 rounded-lg border border-crimson/30 px-2.5 text-xs font-bold text-crimson hover:bg-crimson/5">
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
                      Edit details
                    </summary>
                    <form action={saveStory} className="mt-3">
                      <StoryForm story={story} disabled={false} />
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
            <p className="mt-1 text-xs text-[#6b520f]/80">
              These never appear on the public homepage. Use them to see how a card looks, then add real stories above.
            </p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
              {samples.map((s) => (
                <li key={s.id} className="rounded-xl border border-gold/30 bg-white p-3">
                  <p className="text-[11px] font-bold tracking-[0.08em] text-gold uppercase">Sample</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{s.full_name}</p>
                  <p className="text-xs text-ink/55">{s.achievement}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
