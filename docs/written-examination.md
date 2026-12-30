# Written Examination section (NDA · CDSE · AFCAT · CGCAT)

A database-backed section of the public site, managed from the existing admin console at **`/admin/exams`** (*Written Examination Management*).

| Surface | Route | Source |
| --- | --- | --- |
| Landing page | `/written-examination` | `ExaminationLandingPage` |
| Examination page | `/written-examination/<slug>` | `ExamDetailView` → `ComingSoonPage` or `ExaminationResourceContainer` |
| Homepage section | `/#written-examination` | `WrittenExamSection` (after the hero) |
| Navigation | *Written Exam* (full label *Written Examination* on mobile) | `src/lib/data.ts` |
| Admin | `/admin/exams` | `src/app/admin/(console)/exams` |
| Admin student preview | `/admin/exams/preview/<slug>` | admin-only, any status |
| Sitemap / robots | `/sitemap.xml`, `/robots.txt` | `src/app/sitemap.ts`, `src/app/robots.ts` |

## Setup (one time)

1. In Supabase → SQL Editor, run `supabase/migrations/0012_written_examination.sql` (project `qozibkbjmtmevrydpqrl`). It is additive and safe to re-run. It creates `public.written_examinations`, its RLS and four rows, all **Coming Soon**. The seed uses `ON CONFLICT DO NOTHING`, so re-running never overwrites admin edits.
2. Until the migration is applied (or while credentials are missing) the section renders from the built-in configuration in `src/lib/exams/types.ts` — the same four examinations, all Coming Soon. Nothing breaks.
3. Sign in to `/admin` as a super admin or admin. *Written exams* appears in the sidebar.

No new environment variables. Banner uploads reuse `site-assets` and the existing `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`. Optionally set `NEXT_PUBLIC_SITE_URL` for the sitemap (defaults to `https://www.learnssb.online`).

## Architecture

- **Single source of truth**: `written_examinations.status` (`coming_soon` | `active` | `disabled`). Every page, card, badge, nav entry and guard reads it through `getExaminations()` (`src/lib/exams/queries.ts`).
- **Access guard**: `src/lib/exams/access.ts` (`examAccess`, `canOpenResources`, `canViewExamPage`). Resources open **only** when Active. Admins may preview Coming Soon; Disabled is invisible to everyone except the admin console.
- **Visibility in the database**: RLS hides Disabled rows from anonymous and signed-in students (`written_examinations_public`); writes require `public.is_admin()`.
- **Permissions on the backend**: every admin action calls `requireExamsAdmin()` (session + `admin_users` row + writable role) before using the service client; RLS is the second barrier. Hiding buttons is never the only check.
- **Reusable components**: `ExaminationCard`, `ExaminationStatusBadge`, `ComingSoonPage`, `ExaminationLandingPage`, `ExaminationResourceContainer`, `ExamDetailView` (guard dispatcher), `WrittenExamSection` (homepage). Original line-art illustrations in `ExamArt` (no unlicensed photographs).
- **Central configuration type**:

```ts
type ExamStatus = "coming_soon" | "active" | "disabled";
interface Examination {
  id; slug; abbreviation; full_name; intro; description;
  focus_areas: string[]; services: string[]; services_label;
  banner_path; status: ExamStatus; launch_date; enabled_modules: string[];
  source_references; verified_on; sort_order; created_at;
}
```

## Future activation guide — independently for each examination

For NDA, CDSE, AFCAT or CGCAT (each independently):

1. Open **/admin** → **Written exams**.
2. *(Recommended first)* **Edit details**: verify the syllabus, eligibility and pattern against the official notification, fill **Source references** and **Content verified on**, tick the modules the examination will support.
3. Choose the new status in the **Status** dropdown and press **Apply**:
   - `Coming Soon` → `Active`: the cards show an *Active* badge and *Start preparation*; the examination page opens `ExaminationResourceContainer`. Modules show "Opening soon" until their content is published.
   - `Active` → `Coming Soon`: resources lock again; the Coming Soon page returns.
   - Any → `Disabled`: the examination disappears from the site (URL → 404).
4. Use **Preview** to see exactly what students see. **↑/↓** set display order.
5. Launch date: fill *Launch date* only if approved; it is then shown next to the badge. Leave blank to avoid promising a date.

No code change or redeploy is needed. Every change is written to `audit_log` (`exam.update`, `exam.status`, `exam.reorder`).

## Adding a resource module later

1. Publish the content behind a route under `/written-examination/<slug>/…`.
2. Guard it in that layout/route with `examAccess(exam)` → render `ComingSoonPage` unless `canOpenResources(access)`. `isResourcePath()` shows the convention.
3. Render the module inside `ExaminationResourceContainer`; join new content tables to `written_examinations.status` in RLS as well.
4. New examinations: add the slug to `src/lib/exams/slugs.ts` (proxy 404 check), insert the row, and optionally an illustration in `ExamArt`.

### Suggested future entities (not created yet — create only when needed)

`exam_subjects`, `exam_chapters`, `exam_topics`, `exam_resources` (kind: notes | video | pyq | …; nullable `examination_id` for shared content + `tags` for categorisation), `exam_questions` / `exam_question_options` / `exam_explanations` (reuse the existing OPAM question model where it fits), `exam_tests` (chapter | sectional | full_length), `exam_test_attempts` (reference `auth.users(id)`), `exam_student_progress`, `exam_bookmarks` (questions + resources). Every table gets `enable row level security`, a student policy filtered on the parent examination's `status = 'active'`, and an admin policy using `public.is_admin()`.

## Content rules

- Do not publish syllabus rules, eligibility, marks, negative marking or cut-offs until verified against official sources (UPSC for NDA/CDSE, IAF for AFCAT, Indian Coast Guard for CGCAT).
- Never show test counts, scores, progress or launch dates that are not real and admin-set.
- Coming Soon and Disabled examination pages send `robots: noindex`.

## Rollback

```sql
-- Removes only the Written Examination table and its data. Nothing else is touched.
drop policy if exists written_examinations_public on public.written_examinations;
drop policy if exists written_examinations_admin  on public.written_examinations;
drop trigger if exists written_examinations_touch on public.written_examinations;
drop table if exists public.written_examinations;
```

After a rollback the public section falls back to the built-in configuration; to remove the section entirely, revert this branch.

## Tests

`npm test` covers statuses, ordering, the access guard, resource-path detection, launch-date and banner-path safety, form parsing and module validation (`tests/exams.test.ts`).

## Batches and student batch dashboard (migration 0013)

NDA (and later other examinations) can take batch registrations while the examination is still **Coming Soon**:

1. Run `supabase/migrations/0013_written_exam_batches.sql` in the Supabase SQL Editor (after 0012). It seeds the NDA batch **Sierra 20** with registration open.
2. The NDA Coming Soon page shows the batch cards (`/written-examination/nda#batches`). Until 0013 is applied, the built-in `DEFAULT_BATCHES` in `src/lib/exams/batches.ts` shows the same Sierra 20 card; registering then fails safely with "Batch registration is not available right now."
3. **Register** → `/written-examination/<slug>/batches/<batch>` (login first via `/login?next=…`, same as mentorship). The form reuses the existing `students` row — no second account.
4. After registering, **Open my batch dashboard** → `/written-examination/<slug>/dashboard`, the same workspace layout as `/mentorship/dashboard`. It shows batch, student ID, registration details and a progress bar that stays at 0% until real modules are published. No questions, scores or launch dates are shown.
5. Admins manage batches and registrations at `/admin/exams/batches` (create batch, name, start date, capacity, open/closed, cancel/restore a registration). Every change is audited.

Capacity and open/closed are enforced by the database trigger `exam_batch_guard()` (`BATCH_FULL`, `BATCH_CLOSED`, `BATCH_NOT_FOUND`), not only by the UI.

Rollback: `drop table public.exam_batch_enrolments, public.exam_batches;` and `drop function public.exam_batch_guard();`. The pages fall back to the built-in Sierra 20 card.

## NDA opened (migration 0014)

`0014_nda_active.sql` sets NDA to **Active** with ten modules listed as "Opening soon". Without it the built-in default in `types.ts` already has NDA active. Examination cards (homepage + `/written-examination`) now go straight to `/written-examination/nda/batches/sierra-20` for new visitors, or to `/written-examination/nda/dashboard` for registered students (see `examEntryPath`). Admins can switch NDA back to Coming Soon from `/admin/exams`.
