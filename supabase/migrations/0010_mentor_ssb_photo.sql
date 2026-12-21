-- 0010 · Mentor SSB-board photograph + first published mentor (Sanskar Patel)
-- Run after 0009_homepage_showcase.sql. Additive and safe to re-run.

begin;

-- Optional second photograph (e.g. candidate in SSB dress at the board) shown
-- on the mentor's public profile page.
alter table public.showcase_mentors
  add column if not exists ssb_photo_path    text,
  add column if not exists ssb_photo_caption text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'showcase_mentors_ssb_photo_check'
  ) then
    alter table public.showcase_mentors
      add constraint showcase_mentors_ssb_photo_check
      check (ssb_photo_path is null or ssb_photo_path ~ '^/(mentors|results)/[A-Za-z0-9._/-]+$');
  end if;
end;
$$;

-- Mentor: Sanskar Patel. Photographs supplied by the mentor and stored in
-- public/mentors/sanskar-patel/.
insert into public.showcase_mentors (
  slug, full_name, designation, qualifications, background, expertise, intro,
  photo_path, ssb_photo_path, ssb_photo_caption, is_published, is_sample, sort_order
) values (
  'sanskar-patel',
  'Sanskar Patel',
  'Mentor — SSB Psychology & Personality',
  array[
    'B.Tech in Mathematics and Computing, MITS Gwalior',
    'JEE Main — 93 percentile',
    'Class 12 — 93%',
    'CUET UG — 98%'
  ],
  E'Aspiring defence officer and technologist. Undergraduate at Madhav Institute of Technology and Science (MITS), Gwalior, combining advanced mathematics and computing with a consistent record in national defence examinations.\n\nWritten examinations cleared: CDS 1 2026 · AFCAT 1 2026 · AFCAT 2 2026 · NDA 1 2022 · NDA 2 2022 · NDA 1 2023 · NDA 2 2023.\n\nRecommended at 21 SSB Bhopal, 17 SSB Bangalore and 33 SSB Bhopal.\n\nSSB boards attended: Jalandhar · Allahabad · Bhopal · NSB Kolkata · Bangalore.',
  array[
    'SSB psychology',
    'TAT', 'WAT', 'SRT',
    'Personal interview',
    'GTO tasks',
    'NDA · CDS · AFCAT written exams',
    'Personality development'
  ],
  'A highly driven, disciplined aspirant with three SSB recommendations and multiple NDA, CDS and AFCAT clearances — now guiding candidates to build an authentic, confident SSB profile.',
  '/mentors/sanskar-patel/profile.webp',
  '/mentors/sanskar-patel/ssb-boards.webp',
  'Sanskar Patel at SSB boards (chest numbers 15, 10 and 1).',
  true,
  false,
  0
)
on conflict (slug) do update set
  full_name        = excluded.full_name,
  designation      = excluded.designation,
  qualifications   = excluded.qualifications,
  background       = excluded.background,
  expertise        = excluded.expertise,
  intro            = excluded.intro,
  photo_path       = excluded.photo_path,
  ssb_photo_path   = excluded.ssb_photo_path,
  ssb_photo_caption= excluded.ssb_photo_caption,
  is_published     = excluded.is_published,
  is_sample        = false,
  updated_at       = now();

commit;
