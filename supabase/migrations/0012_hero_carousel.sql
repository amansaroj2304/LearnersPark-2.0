-- 0012 · Homepage hero carousel
-- Run after 0009 (uses public.is_admin() and the site-assets bucket).
-- Additive and safe to re-run. Slide 1 (the main SSB hero) is part of the
-- homepage design; this table holds the banner slides shown after it.

begin;

create table if not exists public.hero_carousel_slides (
  id                uuid primary key default gen_random_uuid(),
  eyebrow           text check (char_length(eyebrow) <= 40),
  heading           text not null check (char_length(heading) between 2 and 120),
  subtitle          text check (char_length(subtitle) <= 200),
  image_path        text not null check (char_length(image_path) <= 300),
  mobile_image_path text check (char_length(mobile_image_path) <= 300),
  alt_text          text not null check (char_length(alt_text) between 2 and 200),
  link_href         text check (link_href is null or link_href in ('/#mentors', '/#results', '/csss', '/opam')),
  link_label        text check (char_length(link_label) <= 40),
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table if not exists public.hero_carousel_settings (
  id          integer primary key check (id = 1),
  autoplay    boolean not null default true,
  interval_ms integer not null default 5000 check (interval_ms between 3000 and 15000),
  transition  text not null default 'fade' check (transition in ('fade', 'slide')),
  updated_at  timestamptz not null default now()
);

insert into public.hero_carousel_settings (id) values (1) on conflict (id) do nothing;

alter table public.hero_carousel_slides   enable row level security;
alter table public.hero_carousel_settings enable row level security;

drop policy if exists hero_carousel_slides_public on public.hero_carousel_slides;
create policy hero_carousel_slides_public on public.hero_carousel_slides
  for select to anon, authenticated
  using (is_active);

drop policy if exists hero_carousel_slides_admin on public.hero_carousel_slides;
create policy hero_carousel_slides_admin on public.hero_carousel_slides
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists hero_carousel_settings_public on public.hero_carousel_settings;
create policy hero_carousel_settings_public on public.hero_carousel_settings
  for select to anon, authenticated
  using (true);

drop policy if exists hero_carousel_settings_admin on public.hero_carousel_settings;
create policy hero_carousel_settings_admin on public.hero_carousel_settings
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Seed the approved slides (images committed under public/hero/).
insert into public.hero_carousel_slides
  (heading, eyebrow, subtitle, image_path, alt_text, link_href, link_label, is_active, sort_order)
select * from (values
  (
    'Recommended at the Services Selection Board',
    'Results & Success Stories',
    'Aspirants who earned their SSB recommendations with steady preparation and discipline.',
    '/hero/results-recommended.webp',
    'Three aspirants in SSB dress standing at the Services Selection Board',
    '/#results', 'See results', true, 0
  ),
  (
    'Vice Admiral M. S. Pawar, PVSM, AVSM, VSM (Retd.)',
    'Distinguished guest · Indian Navy',
    'Former Deputy Chief of the Naval Staff, who met and inspired our aspirants.',
    '/hero/vice-admiral-ms-pawar.webp',
    'Vice Admiral M. S. Pawar with an aspirant from Learners Park',
    '/#mentors', 'Meet our mentors', true, 1
  ),
  (
    'Lt Gen Dushyant Singh, PVSM, AVSM (Retd.)',
    'Distinguished guest · Indian Army',
    'Maratha Light Infantry veteran and Director General of CLAWS, who met our aspirants.',
    '/hero/lt-gen-dyushant-singh.webp',
    'Lt Gen Dushyant Singh addressing aspirants at Learners Park',
    '/#mentors', 'Meet our mentors', true, 2
  ),
  (
    'Air Vice Marshal Anil Golani, VSM (Retd.)',
    'Distinguished guest · Indian Air Force',
    'Flying branch veteran and Director General of CAPSS, who met and inspired our aspirants.',
    '/hero/air-vice-marshal-anil-golani.webp',
    'Air Vice Marshal Anil Golani with an aspirant from Learners Park',
    '/#mentors', 'Meet our mentors', true, 3
  )
) as seed(heading, eyebrow, subtitle, image_path, alt_text, link_href, link_label, is_active, sort_order)
where not exists (select 1 from public.hero_carousel_slides where image_path = seed.image_path);

commit;
