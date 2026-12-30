# Homepage hero carousel

The homepage hero (immediately under the navigation bar) is a carousel.

**Slide 1** is the existing structured hero (`src/components/sections/hero.tsx`): “One Destination for Complete SSB Preparation”, with the Get Started for Free, CSSS Test Free and OPAM Test Free buttons. It is always shown first on every visit, defines the section height and is part of the homepage design, so it is not edited in the admin console.

**Slides 2+** are banner slides: a photo, an optional small label, a heading, an optional description and an optional button that links only to verified LearnSSB pages (`/#mentors`, `/#results`, `/csss`, `/opam`). Text is real HTML next to the photo, so nothing is cropped on tablets and phones.

## Behaviour

- Autoplay every 5 s (configurable 3–15 s) with a 600–700 ms crossfade or slide; loops infinitely.
- Pauses on hover, on keyboard focus inside the carousel, when the browser tab is hidden, and after any manual navigation (resumes after 10 s idle).
- Starts paused for visitors with “reduce motion” set; a play/pause button is shown when autoplay is on.
- Arrows (tablets and up, clear of the floating WhatsApp/Telegram buttons), dots, swipe on touch devices, ← → keys.
- With a single active slide, all carousel controls are hidden and no timers run.
- Inactive slides are `inert`, so their links and buttons cannot be tabbed to.

## Files

- `src/lib/hero/types.ts` – types, validation, safe path and URL helpers (unit tested in `tests/hero.test.ts`).
- `src/lib/hero/builtin.ts` – fallback slides used while the tables do not exist.
- `src/lib/hero/queries.ts` – public read (`getHeroCarousel`).
- `src/components/hero/home-hero-carousel.tsx` – the client carousel.
- `src/components/hero/hero-slide.tsx` – banner slide layout.
- `src/app/admin/(console)/homepage/` – admin: Homepage carousel.
- `supabase/migrations/0012_hero_carousel.sql` – tables, RLS and seeded slides.
- Images: `public/hero/*.webp` (built-in) or `hero/…` in the `site-assets` storage bucket (uploaded).

## Admin: Homepage carousel (`/admin/homepage`)

Admin-only (enforced by `requireAdmin` in the server actions and by RLS `is_admin()`). Add, edit, hide/show, reorder (up/down), preview and delete slides with confirmation; change autoplay, interval and transition. Uploads are compressed to WebP in the browser (max 2400 px) and stored through signed URLs in `site-assets`. Desktop 1920×900 and mobile 1080×1350 are suggested; images are shown uncropped inside a square frame, so the subject's face should be centred.

## Future images

1. Run `0012_hero_carousel.sql` in the Supabase SQL Editor (once).
2. Go to Admin → Homepage carousel → Add a banner slide, upload the image (and an optional mobile crop), fill the heading, choose a button destination and save.
3. Until 0012 is applied, the homepage uses the built-in slides in `src/lib/hero/builtin.ts`.
