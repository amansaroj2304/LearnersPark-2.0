-- 0009 · Homepage showcase: Results & Success Stories, Meet Our Mentors
-- Additive only: creates two new tables, a public image bucket and their RLS.
-- Safe to re-run.
--
-- Public visibility rule (enforced by RLS, not only by the UI):
--   * success_stories  -> is_published and consent_obtained and not is_sample
--   * showcase_mentors -> is_published and not is_sample
-- Sample rows seeded below are `is_sample = true`, so they can never appear on
-- the public homepage; they only give the admin console a labelled preview.

begin;

-- ---------------------------------------------------------------------------
-- 1. Our Results & Success Stories
-- ---------------------------------------------------------------------------
create table if not exists public.success_stories (
  id               uuid primary key default gen_random_uuid(),
  full_name        text not null check (char_length(full_name) between 2 and 80),
  achievement      text not null check (char_length(achievement) between 2 and 160),
  exam             text,
  entry            text,
  academy          text,
  selection_year   int check (selection_year is null or selection_year between 2000 and 2100),
  batch            text,
  testimonial      text check (testimonial is null or char_length(testimonial) <= 1200),
  photo_path       text,
  video_url        text check (video_url is null or video_url ~* '^https://'),
  consent_obtained boolean not null default false,
  is_published     boolean not null default false,
  is_sample        boolean not null default false,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists success_stories_public_idx
  on public.success_stories (sort_order, created_at desc)
  where is_published and consent_obtained and not is_sample;

-- ---------------------------------------------------------------------------
-- 2. Meet Our Mentors (homepage profiles; separate from portal mentor_profiles)
-- ---------------------------------------------------------------------------
create table if not exists public.showcase_mentors (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  full_name        text not null check (char_length(full_name) between 2 and 80),
  designation      text,
  qualifications   text[] not null default '{}',
  background       text,
  expertise        text[] not null default '{}',
  intro            text check (intro is null or char_length(intro) <= 800),
  photo_path       text,
  linkedin_url     text check (linkedin_url is null or linkedin_url ~* '^https://'),
  instagram_url    text check (instagram_url is null or instagram_url ~* '^https://'),
  website_url      text check (website_url is null or website_url ~* '^https://'),
  is_published     boolean not null default false,
  is_sample        boolean not null default false,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists showcase_mentors_public_idx
  on public.showcase_mentors (sort_order, created_at)
  where is_published and not is_sample;

-- ---------------------------------------------------------------------------
-- 3. updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists success_stories_touch on public.success_stories;
create trigger success_stories_touch
  before update on public.success_stories
  for each row execute function public.touch_updated_at();

drop trigger if exists showcase_mentors_touch on public.showcase_mentors;
create trigger showcase_mentors_touch
  before update on public.showcase_mentors
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Row level security
-- ---------------------------------------------------------------------------
alter table public.success_stories  enable row level security;
alter table public.showcase_mentors enable row level security;

drop policy if exists success_stories_public on public.success_stories;
create policy success_stories_public on public.success_stories
  for select to anon, authenticated
  using (is_published and consent_obtained and not is_sample);

drop policy if exists success_stories_admin on public.success_stories;
create policy success_stories_admin on public.success_stories
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists showcase_mentors_public on public.showcase_mentors;
create policy showcase_mentors_public on public.showcase_mentors
  for select to anon, authenticated
  using (is_published and not is_sample);

drop policy if exists showcase_mentors_admin on public.showcase_mentors;
create policy showcase_mentors_admin on public.showcase_mentors
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 5. Public image bucket for candidate and mentor photographs.
--    Uploads go through signed upload URLs created with the service role by an
--    admin; the browser never holds the service key.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets',
  'site-assets',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists site_assets_admin_insert on storage.objects;
create policy site_assets_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-assets' and public.is_admin());

drop policy if exists site_assets_admin_update on storage.objects;
create policy site_assets_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'site-assets' and public.is_admin())
  with check (bucket_id = 'site-assets' and public.is_admin());

drop policy if exists site_assets_admin_delete on storage.objects;
create policy site_assets_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-assets' and public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Sample placeholders (admin preview only, never public)
-- ---------------------------------------------------------------------------
insert into public.success_stories
  (full_name, achievement, exam, entry, academy, selection_year, batch, testimonial, is_published, is_sample, sort_order)
select * from (values
  ('Sample Candidate (placeholder)', 'Recommended — Indian Army', 'NDA', 'NDA entry', 'National Defence Academy, Khadakwasla', 2026, 'Batch 149',
   'This is a sample placeholder. Replace it with a verified candidate story and their consent before publishing.', false, true, 1),
  ('Sample Candidate (placeholder)', 'Recommended — Indian Air Force', 'AFCAT', 'Flying branch', 'Air Force Academy, Dundigal', 2026, 'Batch 2026',
   'This is a sample placeholder. Replace it with a verified candidate story and their consent before publishing.', false, true, 2),
  ('Sample Candidate (placeholder)', 'Recommended — Indian Navy', 'CDS', 'CDS entry', 'Indian Naval Academy, Ezhimala', 2026, 'Batch 2026',
   'This is a sample placeholder. Replace it with a verified candidate story and their consent before publishing.', false, true, 3)
) as v
where not exists (select 1 from public.success_stories where is_sample);

insert into public.showcase_mentors
  (slug, full_name, designation, qualifications, background, expertise, intro, is_published, is_sample, sort_order)
select * from (values
  ('sample-mentor-placeholder', 'Sample Mentor (placeholder)', 'Mentor — Psychology',
   array['Placeholder qualification'],
   'This is a sample placeholder for layout. Replace it with an authentic mentor profile approved by the admin.',
   array['TAT', 'WAT', 'SRT', 'Personal interview'],
   'This is a sample placeholder. It is visible in the admin console only and never on the homepage.', false, true, 1),
  ('sample-mentor-placeholder-gto', 'Sample Mentor (placeholder)', 'Mentor — GTO',
   array['Placeholder qualification'],
   'This is a sample placeholder for layout. Replace it with an authentic mentor profile approved by the admin.',
   array['Group discussion', 'GPE', 'PGT', 'Command task'],
   'This is a sample placeholder. It is visible in the admin console only and never on the homepage.', false, true, 2)
) as v
where not exists (select 1 from public.showcase_mentors where is_sample);

commit;
