-- 0012 · Written Examination section (NDA, CDSE, AFCAT, CGCAT)
-- Run after 0002 (admin schema, defines public.is_admin() and audit_log).
-- Additive only: creates one table, its RLS and four seed rows. Safe to re-run.
--
-- Public visibility rule (enforced by RLS, not only by the UI):
--   * an examination is listed publicly only when status <> 'disabled'
--     ('coming_soon' and 'active' are listed; 'disabled' is hidden).
-- Resource pages are additionally guarded in the app (ExaminationAccessGuard):
--   resources are reachable only when status = 'active'.
-- Seeding uses ON CONFLICT DO NOTHING, so re-running never overwrites edits
-- made from /admin/exams.

begin;

-- ---------------------------------------------------------------------------
-- 1. written_examinations
-- ---------------------------------------------------------------------------
create table if not exists public.written_examinations (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  abbreviation       text not null check (char_length(abbreviation) between 2 and 12),
  full_name          text not null check (char_length(full_name) between 4 and 120),
  intro              text not null check (char_length(intro) between 10 and 400),
  description        text check (description is null or char_length(description) <= 1500),
  focus_areas        text[] not null default '{}',
  services           text[] not null default '{}',
  services_label     text not null default 'Applicable services',
  banner_path        text,
  status             text not null default 'coming_soon'
                     check (status in ('coming_soon', 'active', 'disabled')),
  launch_date        date,               -- optional; only shown when set by an admin
  enabled_modules    text[] not null default '{}',  -- future resource modules
  source_references  text,               -- official notifications used for review
  verified_on        date,               -- date the content was last checked
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists written_examinations_public_idx
  on public.written_examinations (sort_order, created_at)
  where status <> 'disabled';

drop trigger if exists written_examinations_touch on public.written_examinations;
create trigger written_examinations_touch
  before update on public.written_examinations
  for each row execute function public.touch_updated_at();   -- defined in 0009

-- ---------------------------------------------------------------------------
-- 2. Row level security
-- ---------------------------------------------------------------------------
alter table public.written_examinations enable row level security;

drop policy if exists written_examinations_public on public.written_examinations;
create policy written_examinations_public on public.written_examinations
  for select to anon, authenticated
  using (status <> 'disabled');

drop policy if exists written_examinations_admin on public.written_examinations;
create policy written_examinations_admin on public.written_examinations
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Seed: all four examinations start as COMING SOON.
--    Descriptive text only — no syllabus rules, marks, cut-offs or dates.
-- ---------------------------------------------------------------------------
insert into public.written_examinations
  (slug, abbreviation, full_name, intro, description, focus_areas, services, services_label, status, sort_order)
values
  ('nda', 'NDA', 'National Defence Academy Examination',
   'Build your foundation for entry into India''s premier tri-service officer training institution through structured written examination preparation.',
   'Structured written examination preparation for NDA aspirants.',
   array['Mathematics', 'General Ability Test', 'English', 'General Knowledge'],
   array['Army', 'Navy', 'Air Force'], 'Applicable services', 'coming_soon', 1),
  ('cdse', 'CDSE', 'Combined Defence Services Examination',
   'Prepare for officer-entry written examinations through dedicated learning pathways designed around the requirements of different defence academies.',
   'Dedicated written examination preparation pathways for defence academy aspirants.',
   array['English', 'General Knowledge', 'Elementary Mathematics'],
   array['IMA', 'INA', 'AFA', 'OTA'], 'Applicable academies', 'coming_soon', 2),
  ('afcat', 'AFCAT', 'Air Force Common Admission Test',
   'Develop the knowledge, reasoning and aptitude required for Indian Air Force officer-entry examinations.',
   'Structured preparation for Indian Air Force officer-entry examinations.',
   array['English', 'General Awareness', 'Numerical Ability', 'Reasoning and Military Aptitude'],
   array['Flying', 'Ground Duty'], 'Applicable branches', 'coming_soon', 3),
  ('cgcat', 'CGCAT', 'Coast Guard Common Admission Test',
   'Prepare for applicable Indian Coast Guard officer-entry written examinations through structured, branch-specific learning resources.',
   'Structured preparation for applicable Indian Coast Guard officer-entry examinations.',
   array['English', 'General Knowledge', 'Mathematics', 'Reasoning', 'Applicable Professional Knowledge'],
   array['Indian Coast Guard'], 'Applicable service', 'coming_soon', 4)
on conflict (slug) do nothing;

commit;
