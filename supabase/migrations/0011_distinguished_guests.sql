-- 0011 · Distinguished guests + Aman Saroj Gopal as mentor
-- Run after 0009 and 0010. Additive and safe to re-run.
-- Guests are published profiles with is_guest = true; the homepage shows them
-- in a separate "Distinguished guests" strip under the mentor grid.

begin;

alter table public.showcase_mentors
  add column if not exists is_guest boolean not null default false;

insert into public.showcase_mentors (
  slug, full_name, designation, qualifications, background, expertise, intro,
  photo_path, is_published, is_sample, is_guest, sort_order
) values
(
  'aman-saroj-gopal',
  'Aman Saroj Gopal',
  'Founder & Mentor — Learners Park',
  array['M.Sc', 'B.Sc', 'B.Ed', 'NDA — recommended (2016)', 'CDSE — cleared', 'AFCAT — cleared'],
  E'Founder of Learners Park, Gwalior, and former scientist at the Defence Research and Development Organisation (DRDO).\n\n2016 — Recommended for NDA.\n2017 — Cleared Air Force X & Y, Navy AA & SSR and Indian Coast Guard examinations.\n2018–2020 — Cleared CDSE and AFCAT.\n\nWorks with Sabre Officers Defence Academy and Abhilasha Classes, Gwalior.',
  array['SSB interview', 'NDA · CDSE · AFCAT', 'Officer-like qualities', 'Psychology & personality', 'Leadership & discipline'],
  'Combines military discipline, scientific thinking and first-hand experience of defence examinations to guide aspirants through calm, deliberate preparation.',
  '/mentors/aman-saroj-gopal/profile.webp', true, false, false, 0
),
(
  'vice-admiral-ms-pawar',
  'Vice Admiral M. S. Pawar, PVSM, AVSM, VSM (Retd.)',
  'Distinguished guest — Indian Navy',
  array['Sainik School Korukonda alumnus', 'PVSM (2021) · AVSM (2016) · VSM (2011)'],
  'Former Deputy Chief of the Naval Staff of the Indian Navy, who assumed the appointment in January 2019. His presidential awards include the Param Vishisht Seva Medal (2021), Ati Vishisht Seva Medal (2016) and Vishisht Seva Medal (2011).',
  array['Leadership', 'Officer-like qualities', 'Indian Navy careers', 'SSB perspective'],
  'Met and interacted with our aspirants and shared his experience of leadership in the Indian Navy.',
  '/mentors/vice-admiral-ms-pawar/profile.webp', true, false, true, 2
),
(
  'lt-gen-dushyant-singh',
  'Lt Gen Dushyant Singh, PVSM, AVSM (Retd.)',
  'Distinguished guest — Indian Army',
  array['Alumnus, National Defence College', 'PVSM · AVSM'],
  'Commissioned into the 9th Battalion, the Maratha Light Infantry, in December 1981. Alumnus of the National Defence College. Director General, Centre for Land Warfare Studies (CLAWS).',
  array['Leadership', 'Officer-like qualities', 'Indian Army careers', 'Internal security'],
  'Met and interacted with our aspirants and shared his perspective on soldiering and officer leadership.',
  '/mentors/lt-gen-dushyant-singh/profile.webp', true, false, true, 3
),
(
  'air-vice-marshal-anil-golani',
  'Air Vice Marshal Anil Golani, VSM (Retd.)',
  'Distinguished guest — Indian Air Force',
  array['Qualified Flying Instructor, Royal College of Defence Studies (London) alumnus', 'VSM'],
  'Veteran fighter pilot commissioned into the Indian Air Force in 1982; qualified flying instructor, instrument rating instructor and examiner; retired in 2019. Director General, Centre for Aerospace Power and Strategic Studies (CAPSS), New Delhi.',
  array['Leadership', 'Flying branch', 'Indian Air Force careers', 'Officer-like qualities'],
  'Met and interacted with our aspirants and shared his experience of nearly four decades in military aviation.',
  '/mentors/air-vice-marshal-anil-golani/profile.webp', true, false, true, 4
)
on conflict (slug) do update set
  full_name    = excluded.full_name,
  designation  = excluded.designation,
  qualifications = excluded.qualifications,
  background   = excluded.background,
  expertise    = excluded.expertise,
  intro        = excluded.intro,
  photo_path   = excluded.photo_path,
  is_published = excluded.is_published,
  is_guest     = excluded.is_guest,
  updated_at   = now();

commit;
