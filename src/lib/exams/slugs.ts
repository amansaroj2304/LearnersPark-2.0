/**
 * Examination URL slugs. Kept in a small standalone module (no React, no
 * Supabase, no Node APIs) so the proxy can validate /written-examination/<slug>
 * before rendering and answer unknown slugs with a real 404. A new
 * examination means: add its slug here + a row in written_examinations.
 */
export const EXAM_SLUGS = ["nda", "cdse", "afcat", "cgcat"] as const;
