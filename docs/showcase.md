# Homepage showcase: Results & Success Stories, Meet Our Mentors

Two database-backed homepage sections managed from the admin console.

| Section | Homepage anchor | Admin console | Public profile |
| --- | --- | --- | --- |
| Our Results Speak for Themselves | `/#results` | `/admin/results` | — |
| Learn from Those Who Guide You Towards Excellence | `/#mentors` | `/admin/mentors` | `/mentors/<slug>` |

## Setup (one time)

1. In Supabase → SQL Editor, run `supabase/migrations/0009_homepage_showcase.sql` and then `supabase/migrations/0010_mentor_ssb_photo.sql` (project `qozibkbjmtmevrydpqrl`).
   Both are additive and safe to re-run. 0009 creates:
   - `public.success_stories` and `public.showcase_mentors` with RLS,
   - the public `site-assets` storage bucket (5 MB, JPEG/PNG/WebP/AVIF),
   - clearly labelled `is_sample` placeholders, visible **only** in the admin console.

   0010 adds an optional SSB-board photograph to mentor profiles and seeds the first published mentor, Sanskar Patel, with photographs committed under `public/mentors/sanskar-patel/`.

   Photographs may be storage paths (`mentors/…` uploaded from the admin) or repository images (`/mentors/…`).
2. Sign in to `/admin` as a super admin or admin. The new **Results** and **Homepage mentors** items appear in the sidebar.

Until a table exists (or nothing is published) the homepage simply omits that section — nothing breaks.

## What is public

Visibility is enforced by RLS *and* by `publicStories()` / `publicMentors()` in `src/lib/showcase/types.ts`:

- A success story shows only when `is_published` **and** `consent_obtained` and it is not a sample.
- A mentor profile shows only when `is_published` and it is not a sample.
- The admin can never publish a story without ticking the consent box.

## Admin workflow

- **Add** — open "Add a success story" / "Add a mentor profile", upload the photograph, fill the fields, tick *Show on the homepage*.
- **Photographs** — JPG, PNG, WebP or AVIF up to 5 MB. The browser downscales to 1600 px and re-encodes as WebP before a signed upload to `site-assets`; the service key never reaches the browser.
- **Edit** — "Edit details" on each card. Replacing or removing a photo deletes the old file.
- **Publish / unpublish** — one click; the homepage updates on the next request.
- **Order** — the up/down arrows control the homepage order.
- **Delete** — asks for confirmation; removes the record and its photo.
- Every change is written to `audit_log` (`result.*`, `mentor.*`).

## Content rules

- Do not fabricate candidates, selections, testimonials or mentors. Only publish verified information, with written consent for photos, names and quotes.
- Use authentic mentor photographs supplied or approved by the mentor. The initials monogram is only a fallback while a photo is missing.
- Sample rows stay `is_sample = true` and can never be published or edited; add real records instead.

## Tests

`npm test` covers the visibility rules, form parsing/validation, slugs, initials and photo-path safety (`tests/showcase.test.ts`).
