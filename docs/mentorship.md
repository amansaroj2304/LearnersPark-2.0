# LearnSSB Mentorship Programme

A complete mentorship module inside Learners Park with three portals — student, mentor and administrator — on top of the existing Supabase project, authentication and admin console. Nothing in the earlier modules was rebuilt.

## Portals and routes

| Area | Routes | Access |
| --- | --- | --- |
| Public | `/mentorship`, `/mentorship/plans` | Everyone |
| Student | `/mentorship/onboarding`, `/mentorship/dashboard`, `/roadmap`, `/assignments`, `/assignments/[id]`, `/mentor`, `/sessions`, `/performance`, `/notifications`, `/account` | Signed-in student (layout redirects to onboarding if the profile is incomplete) |
| Mentor | `/mentor/apply`, `/mentor`, `/mentor/students`, `/mentor/students/[id]`, `/mentor/evaluations`, `/mentor/evaluations/[id]`, `/mentor/sessions`, `/mentor/sessions/[id]`, `/mentor/availability`, `/mentor/profile` | Any signed-in user with a `mentor_profiles` row; evaluations and assignments require the `approved` status |
| Admin | `/admin/mentorship`, `/admin/mentorship/students`, `/mentors`, `/programmes`, `/assignments`, `/evaluations`, `/payments` | `admin_users` (super admin / admin write; read-only sees data without forms) |

## Data model

Migrations `0006_mentorship.sql` and `0007_mentorship_activation.sql` add:

- `programs`, `subscriptions`, `payments` — freemium and premium plans, verified payment records.
- `mentor_profiles`, `mentor_assignments`, `mentor_notes`, `mentor_availability` — mentor onboarding, capacity checks and private observations.
- `roadmaps`, `roadmap_steps`, `assignments`, `submissions`, `submission_files` — versioned practice work. A partial unique index keeps exactly one `is_latest` submission per assignment per student, so historical versions are never overwritten.
- `evaluation_criteria`, `evaluations`, `evaluation_scores` — developmental feedback per assessment type (TAT, WAT, SRT, SDT, GD, GPE, lecturette, PI, mock SSB).
- `sessions`, `session_participants`, `session_requests`, `messages`, `notifications`, `announcements`, `resources`.

Helpers: `current_student_id`, `current_mentor_id`, `is_admin`, `is_mentor`, `is_assigned_mentor`, `student_has_tier`, `mentor_can_evaluate_submission`, `activate_free_programme`, `activate_subscription`, `expire_subscriptions`.

Every table has RLS enabled. Students see only their own records, mentors see only assigned students, and administrators use the service-role client behind the `admin_users` check. Every administrative write inserts into `audit_log`.

The student profile keeps the existing permanent `LP-000001` identity. Upgrading adds a subscription row to the same profile — it never creates a second account. Expired premium content becomes read-only, and old evaluations remain visible.

## Premium activation and payments

Premium is granted only by:

1. A verified Razorpay webhook (`POST /api/mentorship/webhook`) whose HMAC signature matches `RAZORPAY_WEBHOOK_SECRET` and whose amount matches the stored order.
2. An audited administrator manual payment record.

The browser's "success" callback never grants access; it only asks the student to refresh after the webhook confirms.

Checkout is `POST /api/mentorship/checkout`, which creates a `payments` row and a Razorpay order. When Razorpay keys are absent it returns 503 and the pricing page asks students to contact the programme team, so the site works before payments are configured.

### Razorpay setup

1. Create a Razorpay account and generate API keys.
2. Set these Vercel environment variables (Production and Preview):

   ```
   RAZORPAY_KEY_ID=rzp_live_...
   RAZORPAY_KEY_SECRET=...
   RAZORPAY_WEBHOOK_SECRET=...   # the secret you choose when creating the webhook
   ```

3. In the Razorpay dashboard add a webhook pointing to `https://www.learnssb.online/api/mentorship/webhook` with the events `payment.captured` and `order.paid`.
4. Verify a live ₹1 test payment against a test programme before announcing plans.

Manual UPI/bank payments can be recorded at `/admin/mentorship/payments`; they are attributed to the administrator and audited.

## Storage

The `mentorship` bucket is private (50 MB per file, PDF/images/audio/video/text). Uploads happen through server actions; downloads use 30-minute signed URLs generated with the service role. Create it by applying `0007_mentorship_activation.sql` (it is idempotent).

## Evaluations disclaimer

Mentor ratings are internal learning metrics. Every evaluation screen and the public page state that they are not official SSB or psychologist scores and do not predict recommendation.

## Testing

`npm run build` and `npx tsc --noEmit` must pass. The end-to-end flow (onboarding → free assignment submission → mentor approval and assignment → evaluation → student feedback → session scheduling → manual payment → checkout refusal without keys → webhook signature rejection) was exercised against the Supabase project with isolated browser contexts per role.
