# LearnSSB Mentorship Programme

A complete mentorship module inside Learners Park with three portals — student, mentor and administrator — on top of the existing Supabase project, authentication and admin console. Nothing in the earlier modules was rebuilt.

**The programme is free for every registered candidate.** Payments and premium plans are paused (`MENTORSHIP_FREE_FOR_ALL = true` in `src/lib/mentorship/constants.ts`, migration `0008_mentorship_free_for_all.sql`): every student gets full access to the roadmap, assignments, mentor evaluations and sessions. Premium programme rows are kept but hidden (`is_active = false`) for a future paid launch, all assignments are marked `free`, and the checkout endpoint returns 503.

## Portals and routes

| Area | Routes | Access |
| --- | --- | --- |
| Public | `/mentorship`, `/mentorship/plans` (what is included — no pricing) | Everyone |
| Student | `/mentorship/onboarding`, `/mentorship/dashboard`, `/roadmap`, `/assignments`, `/assignments/[id]`, `/mentor`, `/sessions`, `/performance`, `/notifications`, `/account` | Signed-in student (layout redirects to onboarding if the profile is incomplete) |
| Mentor | `/mentor/apply`, `/mentor`, `/mentor/students`, `/mentor/students/[id]`, `/mentor/evaluations`, `/mentor/evaluations/[id]`, `/mentor/sessions`, `/mentor/sessions/[id]`, `/mentor/availability`, `/mentor/profile` | Any signed-in user with a `mentor_profiles` row; evaluations and assignments require the `approved` status |
| Admin | `/admin/mentorship`, `/admin/mentorship/students`, `/mentors`, `/programmes`, `/assignments`, `/evaluations` | `admin_users` (super admin / admin write; read-only sees data without forms) |

## Data model

Migrations `0006_mentorship.sql` and `0007_mentorship_activation.sql` add:

- `programs`, `subscriptions`, `payments` — plan catalogue and records retained for a future paid launch; currently every student has full free access.
- `mentor_profiles`, `mentor_assignments`, `mentor_notes`, `mentor_availability` — mentor onboarding, capacity checks and private observations.
- `roadmaps`, `roadmap_steps`, `assignments`, `submissions`, `submission_files` — versioned practice work. A partial unique index keeps exactly one `is_latest` submission per assignment per student, so historical versions are never overwritten.
- `evaluation_criteria`, `evaluations`, `evaluation_scores` — developmental feedback per assessment type (TAT, WAT, SRT, SDT, GD, GPE, lecturette, PI, mock SSB).
- `sessions`, `session_participants`, `session_requests`, `messages`, `notifications`, `announcements`, `resources`.

Helpers: `current_student_id`, `current_mentor_id`, `is_admin`, `is_mentor`, `is_assigned_mentor`, `student_has_tier`, `mentor_can_evaluate_submission`, `activate_free_programme`, `activate_subscription`, `expire_subscriptions`.

Every table has RLS enabled. Students see only their own records, mentors see only assigned students, and administrators use the service-role client behind the `admin_users` check. Every administrative write inserts into `audit_log`.

The student profile keeps the existing permanent `LP-000001` identity; one profile holds every submission and evaluation. Every candidate automatically receives the free programme, which currently includes all content.

## Payments (paused)

Payments are intentionally switched off. With `MENTORSHIP_FREE_FOR_ALL = true`:

- Every student is treated as fully entitled; no upgrade prompts or premium badges are shown.
- `/mentorship/plans` explains what is included at ₹0 and contains no checkout.
- `POST /api/mentorship/checkout` returns 503 ("Payments are not open").
- `/admin/mentorship/payments` redirects to the mentorship dashboard and the nav entry is hidden.

The Razorpay integration (checkout route, HMAC-verified webhook, `activate_subscription` RPC) remains in the codebase for a later launch. To enable paid plans, set the flag to `false`, reactivate the premium programme rows and configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`; premium access is granted only by a verified webhook or an audited admin record, never by the browser callback.

## Storage

The `mentorship` bucket is private (50 MB per file, PDF/images/audio/video/text). Uploads happen through server actions; downloads use 30-minute signed URLs generated with the service role. Create it by applying `0007_mentorship_activation.sql` (it is idempotent).

## Evaluations disclaimer

Mentor ratings are internal learning metrics. Every evaluation screen and the public page state that they are not official SSB or psychologist scores and do not predict recommendation.

## Testing

`npm run build` and `npx tsc --noEmit` must pass. The end-to-end flow (onboarding → assignment submission → mentor approval and assignment → evaluation → student feedback → session scheduling → checkout refusal while payments are paused → webhook signature rejection) was exercised against the Supabase project with isolated browser contexts per role.
