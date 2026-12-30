import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, ExternalLink, Lock, Pencil, Plus } from "lucide-react";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { ImageUpload } from "@/components/admin/image-upload";
import { canWrite, getAdminState } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { BUILTIN_HERO_SLIDES, isMissingTable } from "@/lib/hero/builtin";
import {
  DEFAULT_SETTINGS,
  SLIDE_COLUMNS,
  VERIFIED_HERO_LINKS,
  heroImageUrl,
  inSlideOrder,
  normaliseSettings,
  type HeroSettings,
  type HeroSlide,
} from "@/lib/hero/types";
import { deleteHeroSlide, moveHeroSlide, saveHeroSettings, saveHeroSlide, setHeroSlideActive } from "./actions";

export const instant = false;

const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-sm text-ink";

function Field({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`space-y-1 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="block text-[11px] font-bold tracking-[0.08em] text-ink/50 uppercase">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-ink/45">{hint}</span>}
    </label>
  );
}

function SlideForm({ slide }: { slide?: HeroSlide }) {
  return (
    <div className="grid gap-4 rounded-2xl border border-ink/10 bg-[#f7f8f1] p-4">
      {slide && <input type="hidden" name="id" value={slide.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <ImageUpload kind="hero" initialPath={slide?.image_path} label="Banner image · desktop and tablet" aspect="aspect-square" />
        <ImageUpload kind="hero" initialPath={slide?.mobile_image_path} label="Mobile image (optional portrait crop)" aspect="aspect-square" />
      </div>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <Field label="Small label above the heading (optional)">
          <input name="eyebrow" maxLength={40} defaultValue={slide?.eyebrow ?? ""} className={input} placeholder="Distinguished guest · Indian Navy" />
        </Field>
        <Field label="Heading">
          <input name="heading" required maxLength={120} defaultValue={slide?.heading} className={input} />
        </Field>
        <Field label="Short description (optional)" wide>
          <input name="subtitle" maxLength={200} defaultValue={slide?.subtitle ?? ""} className={input} />
        </Field>
        <Field label="Image description for screen readers" wide>
          <input name="altText" maxLength={200} defaultValue={slide?.alt_text ?? ""} className={input} placeholder="Defaults to the heading" />
        </Field>
        <Field label="Button destination" hint="Only verified LearnSSB pages can be linked.">
          <select name="linkHref" defaultValue={slide?.link_href ?? ""} className={input}>
            <option value="">No button</option>
            {VERIFIED_HERO_LINKS.map((l) => (
              <option key={l.href} value={l.href}>
                {l.label} ({l.href})
              </option>
            ))}
          </select>
        </Field>
        <div className="flex items-end gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="isActive" defaultChecked={slide?.is_active ?? true} className="h-4 w-4 accent-[#6b0812]" />
            Active in the carousel
          </label>
        </div>
        <div className="sm:col-span-2">
          <button className="h-10 rounded-lg bg-crimson px-5 text-sm font-bold text-white hover:bg-crimson-shape disabled:opacity-60">
            {slide ? "Save slide" : "Add slide"}
          </button>
        </div>
      </fieldset>
    </div>
  );
}

export default async function AdminHomeCarouselPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();
  if (!service) return <p className="p-8 text-sm text-crimson">Database is not configured.</p>;

  const [slidesRes, settingsRes] = await Promise.all([
    service.from("hero_carousel_slides").select(SLIDE_COLUMNS).order("sort_order").order("created_at").limit(100),
    service.from("hero_carousel_settings").select("autoplay,interval_ms,transition").eq("id", 1).maybeSingle(),
  ]);
  const tableMissing = Boolean(slidesRes.error && isMissingTable(slidesRes.error));
  const slides = inSlideOrder((slidesRes.data ?? []) as HeroSlide[]);
  const settings: HeroSettings = normaliseSettings(
    tableMissing ? DEFAULT_SETTINGS : ((settingsRes.data as HeroSettings | null) ?? null),
  );
  const shown = tableMissing ? BUILTIN_HERO_SLIDES : slides;
  const live = shown.filter((s) => s.is_active).length;

  return (
    <>
      <PageHeader
        title="Homepage carousel"
        description={`The hero always opens on the main SSB banner, then rotates through ${live} active slide${live === 1 ? "" : "s"}.`}
        actions={
          <Link href="/" target="_blank" className="h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold leading-[2.4rem] text-ink hover:bg-ink/5">
            View homepage
          </Link>
        }
      />

      <div className="space-y-6 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">{saved}</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}
        {tableMissing && (
          <p className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-[#6b520f]">
            The carousel tables are not created yet, so the homepage uses the built-in slides listed below. Run{" "}
            <code className="rounded bg-white/60 px-1">0012_hero_carousel.sql</code> in the Supabase SQL Editor to edit them from here.
          </p>
        )}

        {/* Slide 1: the fixed structured hero */}
        <article className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink/10 bg-white p-4">
          <Lock className="h-4 w-4 text-ink/40" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-ink">Slide 1 · Complete SSB Preparation</h2>
              <Badge tone="green">Always first</Badge>
            </div>
            <p className="mt-0.5 text-xs text-ink/55">
              The main hero with “Get Started for Free”, CSSS and OPAM buttons. It opens every visit before the carousel rotates. Its
              content is part of the homepage design and is not edited here.
            </p>
          </div>
        </article>

        {/* Settings */}
        <section className="rounded-2xl border border-ink/10 bg-white p-4">
          <h2 className="text-sm font-bold text-ink">Slideshow settings</h2>
          <form action={saveHeroSettings} className="mt-3 flex flex-wrap items-end gap-4">
            <label className="flex h-9 items-center gap-2 text-sm">
              <input type="checkbox" name="autoplay" defaultChecked={settings.autoplay} className="h-4 w-4 accent-[#6b0812]" />
              Autoplay
            </label>
            <Field label="Seconds per slide">
              <input type="number" name="intervalSeconds" min={3} max={15} defaultValue={Math.round(settings.interval_ms / 1000)} className={`${input} w-28`} />
            </Field>
            <Field label="Transition">
              <select name="transition" defaultValue={settings.transition} className={`${input} w-40`}>
                <option value="fade">Crossfade</option>
                <option value="slide">Slide</option>
              </select>
            </Field>
            {writable && (
              <button className="h-9 rounded-lg border border-ink/15 px-4 text-sm font-bold text-ink hover:bg-ink/5">Save settings</button>
            )}
          </form>
        </section>

        {writable && !tableMissing && (
          <details open={slides.length === 0}>
            <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-bold text-white hover:bg-ink/90 [&::-webkit-details-marker]:hidden">
              <Plus className="h-4 w-4" />
              Add a banner slide
            </summary>
            <form action={saveHeroSlide} className="mt-3">
              <SlideForm />
            </form>
          </details>
        )}

        {shown.length === 0 ? (
          <EmptyState title="No banner slides yet" description="The homepage shows only the main hero until a slide is added." />
        ) : (
          <div className="space-y-3">
            {shown.map((slide, index) => {
              const url = heroImageUrl(slide.image_path);
              return (
                <article key={slide.id} className="rounded-2xl border border-ink/10 bg-white p-4">
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f7f8f1]">
                      {url ? (
                        // eslint-disable-next-line @next/next/no-img-element -- storage image, fixed size
                        <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-bold text-ink">
                          {index + 2}. {slide.heading}
                        </h2>
                        <Badge tone={slide.is_active ? "green" : "grey"}>{slide.is_active ? "Live" : "Hidden"}</Badge>
                      </div>
                      <p className="mt-0.5 text-sm text-crimson">{slide.eyebrow || "—"}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-ink/55">{slide.subtitle}</p>
                    </div>
                    {writable && !tableMissing && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <form action={moveHeroSlide}>
                          <input type="hidden" name="id" value={slide.id} />
                          <input type="hidden" name="direction" value="up" />
                          <button disabled={index === 0} aria-label={`Move ${slide.heading} up`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5 disabled:opacity-30">
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                        </form>
                        <form action={moveHeroSlide}>
                          <input type="hidden" name="id" value={slide.id} />
                          <input type="hidden" name="direction" value="down" />
                          <button disabled={index === shown.length - 1} aria-label={`Move ${slide.heading} down`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5 disabled:opacity-30">
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </form>
                        <form action={setHeroSlideActive}>
                          <input type="hidden" name="id" value={slide.id} />
                          <input type="hidden" name="active" value={slide.is_active ? "false" : "true"} />
                          <button className="flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 px-2.5 text-xs font-bold text-ink hover:bg-ink/5">
                            {slide.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {slide.is_active ? "Hide" : "Show"}
                          </button>
                        </form>
                        <Link href="/" target="_blank" aria-label={`Preview ${slide.heading} on the homepage`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink/70 hover:bg-ink/5">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <form action={deleteHeroSlide}>
                          <input type="hidden" name="id" value={slide.id} />
                          <ConfirmSubmit message={`Delete the slide “${slide.heading}”? This cannot be undone.`} className="h-8 rounded-lg border border-crimson/30 px-2.5 text-xs font-bold text-crimson hover:bg-crimson/5">
                            Delete
                          </ConfirmSubmit>
                        </form>
                      </div>
                    )}
                  </div>
                  {writable && !tableMissing && (
                    <details className="mt-3 border-t border-ink/8 pt-3">
                      <summary className="flex w-fit cursor-pointer items-center gap-1.5 text-xs font-bold text-crimson [&::-webkit-details-marker]:hidden">
                        <Pencil className="h-3.5 w-3.5" />
                        Edit slide
                      </summary>
                      <form action={saveHeroSlide} className="mt-3">
                        <SlideForm slide={slide} />
                      </form>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
