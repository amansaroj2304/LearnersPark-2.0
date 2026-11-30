-- 0006 · Mentorship programme (Launch 1 + core Launch 2)
-- Additive only: existing tables are extended, never rebuilt.
-- Every table carries RLS; mentors are scoped by active mentor_assignments.

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 0. Student profile fields used by the mentorship programme
-- ---------------------------------------------------------------------------
alter table public.students add column if not exists entry_type text;
alter table public.students add column if not exists exam text;
alter table public.students add column if not exists attempts int not null default 0;
alter table public.students add column if not exists recommended_before boolean not null default false;
alter table public.students add column if not exists target_date date;
alter table public.students add column if not exists mentorship_pref text;
alter table public.students add column if not exists onboarded_at timestamptz;

-- ---------------------------------------------------------------------------
-- 1. Programmes (free + premium packages; prices and durations are data)
-- ---------------------------------------------------------------------------
create table if not exists public.programs (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  tier             text not null check (tier in ('free', 'premium')),
  tagline          text,
  description      text,
  price_paise      int  not null default 0 check (price_paise >= 0),
  duration_days    int  check (duration_days is null or duration_days > 0),
  features         jsonb not null default '[]'::jsonb,
  evaluation_quota int,
  session_quota    int,
  mentor_support   boolean not null default false,
  is_active        boolean not null default true,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete restrict,
  status     text not null default 'active' check (status in ('active', 'expired', 'cancelled')),
  starts_at  timestamptz not null default now(),
  expires_at timestamptz,
  source     text not null default 'free' check (source in ('free', 'razorpay', 'manual')),
  created_at timestamptz not null default now()
);
create unique index if not exists subscriptions_one_active_per_program
  on public.subscriptions (student_id, program_id) where status = 'active';
create index if not exists subscriptions_student_idx on public.subscriptions (student_id, status);

create table if not exists public.payments (
  id                  uuid primary key default gen_random_uuid(),
  student_id          uuid not null references public.students(id) on delete cascade,
  program_id          uuid references public.programs(id) on delete set null,
  subscription_id     uuid references public.subscriptions(id) on delete set null,
  amount_paise        int  not null check (amount_paise >= 0),
  currency            text not null default 'INR',
  provider            text not null default 'razorpay' check (provider in ('razorpay', 'manual')),
  provider_order_id   text,
  provider_payment_id text,
  status              text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded')),
  notes               text,
  raw                 jsonb,
  verified_by         uuid references auth.users(id) on delete set null,
  verified_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create unique index if not exists payments_provider_payment_uidx
  on public.payments (provider_payment_id) where provider_payment_id is not null;
create index if not exists payments_student_idx on public.payments (student_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 2. Mentors and assignments
-- ---------------------------------------------------------------------------
create table if not exists public.mentor_profiles (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null unique references auth.users(id) on delete cascade,
  full_name     text not null default '',
  email         text not null default '',
  phone         text,
  qualification text,
  experience    text,
  expertise     text[] not null default '{}',
  bio           text,
  capacity      int not null default 25 check (capacity between 1 and 200),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  approved_by   uuid references auth.users(id) on delete set null,
  approved_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.mentor_assignments (
  id          uuid primary key default gen_random_uuid(),
  mentor_id   uuid not null references public.mentor_profiles(id) on delete cascade,
  student_id  uuid not null references public.students(id) on delete cascade,
  status      text not null default 'active' check (status in ('active', 'ended')),
  assigned_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  ended_at    timestamptz,
  note        text
);
create unique index if not exists mentor_assignments_one_active
  on public.mentor_assignments (student_id) where status = 'active';
create index if not exists mentor_assignments_mentor_idx on public.mentor_assignments (mentor_id, status);

-- ---------------------------------------------------------------------------
-- 3. Roadmaps, assignments, submissions
-- ---------------------------------------------------------------------------
create table if not exists public.roadmaps (
  id          uuid primary key default gen_random_uuid(),
  program_id  uuid not null unique references public.programs(id) on delete cascade,
  title       text not null,
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.roadmap_steps (
  id                uuid primary key default gen_random_uuid(),
  roadmap_id        uuid not null references public.roadmaps(id) on delete cascade,
  module            text not null,
  title             text not null,
  description       text,
  resources         jsonb not null default '[]'::jsonb,
  estimated_minutes int,
  position          int not null default 0,
  created_at        timestamptz not null default now()
);
create index if not exists roadmap_steps_roadmap_idx on public.roadmap_steps (roadmap_id, position);

create table if not exists public.assignments (
  id           uuid primary key default gen_random_uuid(),
  program_id   uuid references public.programs(id) on delete cascade,
  student_id   uuid references public.students(id) on delete cascade,
  title        text not null,
  category     text not null check (category in ('foundation', 'psychology', 'gto', 'interview', 'personality', 'final')),
  instructions text not null default '',
  resources    jsonb not null default '[]'::jsonb,
  access_tier  text not null default 'free' check (access_tier in ('free', 'premium')),
  due_at       timestamptz,
  allow_files  boolean not null default true,
  status       text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists assignments_program_idx on public.assignments (program_id, status);

create table if not exists public.submissions (
  id                     uuid primary key default gen_random_uuid(),
  assignment_id          uuid not null references public.assignments(id) on delete cascade,
  student_id             uuid not null references public.students(id) on delete cascade,
  version                int not null default 1,
  content                text,
  link_url               text,
  status                 text not null default 'submitted' check (status in ('submitted', 'evaluated', 'returned')),
  resubmission_allowed   boolean not null default false,
  is_latest              boolean not null default true,
  submitted_at           timestamptz not null default now(),
  unique (assignment_id, student_id, version)
);
create unique index if not exists submissions_one_latest
  on public.submissions (assignment_id, student_id) where is_latest;
create index if not exists submissions_student_idx on public.submissions (student_id, submitted_at desc);
create index if not exists submissions_status_idx on public.submissions (status, submitted_at);

create table if not exists public.submission_files (
  id            uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  storage_path  text not null,
  file_name     text not null,
  mime_type     text,
  size_bytes    bigint,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. Evaluations
-- ---------------------------------------------------------------------------
create table if not exists public.evaluation_criteria (
  id          uuid primary key default gen_random_uuid(),
  category    text not null,
  key         text not null,
  label       text not null,
  description text,
  weight      numeric(4,2) not null default 1,
  position    int not null default 0,
  unique (category, key)
);

create table if not exists public.evaluations (
  id              uuid primary key default gen_random_uuid(),
  submission_id   uuid not null unique references public.submissions(id) on delete cascade,
  mentor_id       uuid not null references public.mentor_profiles(id) on delete restrict,
  overall_rating  numeric(3,1) check (overall_rating between 1 and 10),
  summary         text not null default '',
  strengths       text,
  improvements    text,
  next_activities text,
  follow_up_date  date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.evaluation_scores (
  id            uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations(id) on delete cascade,
  criterion_id  uuid not null references public.evaluation_criteria(id) on delete restrict,
  score         int not null check (score between 1 and 5),
  remarks       text,
  unique (evaluation_id, criterion_id)
);

-- ---------------------------------------------------------------------------
-- 5. Sessions, messages, notes
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id           uuid primary key default gen_random_uuid(),
  mentor_id    uuid not null references public.mentor_profiles(id) on delete cascade,
  title        text not null,
  session_type text not null default 'one_to_one' check (session_type in ('one_to_one', 'group', 'mock')),
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  meeting_link text,
  status       text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  summary      text,
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists sessions_mentor_idx on public.sessions (mentor_id, starts_at desc);

create table if not exists public.session_participants (
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  attendance text not null default 'pending' check (attendance in ('pending', 'present', 'absent')),
  marked_at  timestamptz,
  primary key (session_id, student_id)
);

create table if not exists public.session_requests (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.students(id) on delete cascade,
  mentor_id    uuid references public.mentor_profiles(id) on delete set null,
  preferred_at timestamptz,
  topic        text not null,
  status       text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at   timestamptz not null default now(),
  decided_at   timestamptz
);

create table if not exists public.mentor_availability (
  id         uuid primary key default gen_random_uuid(),
  mentor_id  uuid not null references public.mentor_profiles(id) on delete cascade,
  weekday    int not null check (weekday between 0 and 6),
  start_time time not null,
  end_time   time not null,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  mentor_id  uuid not null references public.mentor_profiles(id) on delete cascade,
  sender_id  uuid not null references auth.users(id) on delete cascade,
  body       text not null check (length(body) between 1 and 4000),
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_thread_idx on public.messages (student_id, mentor_id, created_at);

create table if not exists public.mentor_notes (
  id         uuid primary key default gen_random_uuid(),
  mentor_id  uuid not null references public.mentor_profiles(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  note       text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. Notifications, announcements, resources
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null,
  title      text not null,
  body       text,
  href       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.announcements (
  id         uuid primary key default gen_random_uuid(),
  program_id uuid references public.programs(id) on delete cascade,
  title      text not null,
  body       text not null,
  published  boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.resources (
  id          uuid primary key default gen_random_uuid(),
  program_id  uuid references public.programs(id) on delete cascade,
  title       text not null,
  description text,
  url         text not null,
  category    text not null default 'general',
  access_tier text not null default 'free' check (access_tier in ('free', 'premium')),
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. Helper functions (security definer to keep policies simple and fast)
-- ---------------------------------------------------------------------------
create or replace function public.current_student_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.students where user_id = auth.uid();
$$;

create or replace function public.current_mentor_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.mentor_profiles
  where user_id = auth.uid() and status = 'approved';
$$;

create or replace function public.is_mentor()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.mentor_profiles
    where user_id = auth.uid() and status = 'approved'
  );
$$;

create or replace function public.is_assigned_mentor(p_student uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.mentor_assignments ma
    join public.mentor_profiles mp on mp.id = ma.mentor_id
    where ma.student_id = p_student
      and ma.status = 'active'
      and mp.user_id = auth.uid()
      and mp.status = 'approved'
  );
$$;

create or replace function public.student_has_tier(p_student uuid, p_tier text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.subscriptions s
    join public.programs p on p.id = s.program_id
    where s.student_id = p_student
      and s.status = 'active'
      and (s.expires_at is null or s.expires_at > now())
      and p.tier = p_tier
  );
$$;

create or replace function public.student_in_program(p_student uuid, p_program uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions s
    where s.student_id = p_student
      and s.program_id = p_program
      and s.status = 'active'
      and (s.expires_at is null or s.expires_at > now())
  );
$$;

create or replace function public.mentor_can_see_assignment(p_assignment uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.assignments a
    where a.id = p_assignment
      and (a.status = 'published' or a.created_by = auth.uid())
  );
$$;

create or replace function public.mentor_can_evaluate_submission(p_submission uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.submissions s
    where s.id = p_submission and public.is_assigned_mentor(s.student_id)
  );
$$;

-- Security definer helpers break the sessions <-> session_participants policy
-- recursion (policies must not reference each other's tables directly).
create or replace function public.is_session_participant(p_session uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.session_participants sp
    where sp.session_id = p_session and sp.student_id = public.current_student_id()
  );
$$;

create or replace function public.mentor_owns_session(p_session uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.sessions s
    where s.id = p_session and s.mentor_id = public.current_mentor_id()
  );
$$;

-- Expire dated subscriptions. Called before reads; also safe to run from cron.
create or replace function public.expire_subscriptions()
returns void language sql security definer set search_path = public as $$
  update public.subscriptions
  set status = 'expired'
  where status = 'active' and expires_at is not null and expires_at <= now();
$$;

-- Free programme is attached automatically, exactly once.
create or replace function public.activate_free_programme(p_student uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_program uuid;
begin
  select id into v_program from public.programs where tier = 'free' and is_active order by sort_order limit 1;
  if v_program is null then
    return;
  end if;
  insert into public.subscriptions (student_id, program_id, status, starts_at, expires_at, source)
  values (p_student, v_program, 'active', now(), null, 'free')
  on conflict (student_id, program_id) where status = 'active' do nothing;
end;
$$;

create or replace function public.handle_new_student_mentorship()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.activate_free_programme(new.id);
  insert into public.notifications (user_id, kind, title, body, href)
  values (
    new.user_id,
    'welcome',
    'Your mentorship profile is ready',
    'The free SSB mentorship programme is active on your account.',
    '/mentorship/dashboard'
  );
  return new;
end;
$$;

drop trigger if exists on_student_created_mentorship on public.students;
create trigger on_student_created_mentorship
  after insert on public.students
  for each row execute function public.handle_new_student_mentorship();

-- Mentors cannot approve themselves.
create or replace function public.guard_mentor_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending' and auth.uid() is not null and not public.is_admin() then
      new.status := 'pending';
    end if;
    return new;
  end if;
  if new.status is distinct from old.status and auth.uid() is not null and not public.is_admin() then
    raise exception 'Mentor status can only be changed by an administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists mentor_profiles_guard_status on public.mentor_profiles;
create trigger mentor_profiles_guard_status
  before insert or update on public.mentor_profiles
  for each row execute function public.guard_mentor_status();

-- ---------------------------------------------------------------------------
-- 8. Row level security
-- ---------------------------------------------------------------------------
alter table public.programs             enable row level security;
alter table public.subscriptions        enable row level security;
alter table public.payments             enable row level security;
alter table public.mentor_profiles      enable row level security;
alter table public.mentor_assignments   enable row level security;
alter table public.roadmaps             enable row level security;
alter table public.roadmap_steps        enable row level security;
alter table public.assignments          enable row level security;
alter table public.submissions          enable row level security;
alter table public.submission_files     enable row level security;
alter table public.evaluation_criteria  enable row level security;
alter table public.evaluations          enable row level security;
alter table public.evaluation_scores    enable row level security;
alter table public.sessions             enable row level security;
alter table public.session_participants enable row level security;
alter table public.session_requests     enable row level security;
alter table public.mentor_availability  enable row level security;
alter table public.messages             enable row level security;
alter table public.mentor_notes         enable row level security;
alter table public.notifications        enable row level security;
alter table public.announcements        enable row level security;
alter table public.resources            enable row level security;

-- students: mentors can read their assigned students
drop policy if exists students_select_mentor on public.students;
create policy students_select_mentor on public.students
  for select using (public.is_assigned_mentor(id));

-- programs
drop policy if exists programs_select on public.programs;
create policy programs_select on public.programs
  for select to authenticated using (is_active or public.is_admin());
drop policy if exists programs_admin on public.programs;
create policy programs_admin on public.programs
  for all using (public.is_admin()) with check (public.is_admin());

-- subscriptions
drop policy if exists subscriptions_select on public.subscriptions;
create policy subscriptions_select on public.subscriptions
  for select using (student_id = public.current_student_id() or public.is_admin() or public.is_assigned_mentor(student_id));
drop policy if exists subscriptions_admin on public.subscriptions;
create policy subscriptions_admin on public.subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- payments: students read their own, only admins write (server-side)
drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments
  for select using (student_id = public.current_student_id() or public.is_admin());
drop policy if exists payments_admin on public.payments;
create policy payments_admin on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

-- mentor profiles
drop policy if exists mentor_profiles_select on public.mentor_profiles;
create policy mentor_profiles_select on public.mentor_profiles
  for select to authenticated using (
    status = 'approved' or user_id = auth.uid() or public.is_admin()
  );
drop policy if exists mentor_profiles_insert on public.mentor_profiles;
create policy mentor_profiles_insert on public.mentor_profiles
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists mentor_profiles_update on public.mentor_profiles;
create policy mentor_profiles_update on public.mentor_profiles
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- assignments
drop policy if exists mentor_assignments_select on public.mentor_assignments;
create policy mentor_assignments_select on public.mentor_assignments
  for select using (
    public.is_admin()
    or student_id = public.current_student_id()
    or mentor_id = public.current_mentor_id()
  );
drop policy if exists mentor_assignments_admin on public.mentor_assignments;
create policy mentor_assignments_admin on public.mentor_assignments
  for all using (public.is_admin()) with check (public.is_admin());

-- roadmaps + steps
drop policy if exists roadmaps_select on public.roadmaps;
create policy roadmaps_select on public.roadmaps
  for select using (
    public.is_admin() or public.is_mentor()
    or exists (select 1 from public.subscriptions s
               where s.student_id = public.current_student_id() and s.program_id = roadmaps.program_id
                 and s.status = 'active')
  );
drop policy if exists roadmaps_admin on public.roadmaps;
create policy roadmaps_admin on public.roadmaps
  for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists roadmap_steps_select on public.roadmap_steps;
create policy roadmap_steps_select on public.roadmap_steps
  for select using (
    exists (select 1 from public.roadmaps r where r.id = roadmap_id)
  );
drop policy if exists roadmap_steps_admin on public.roadmap_steps;
create policy roadmap_steps_admin on public.roadmap_steps
  for all using (public.is_admin()) with check (public.is_admin());

-- assignments
drop policy if exists assignments_select_student on public.assignments;
create policy assignments_select_student on public.assignments
  for select using (
    status = 'published'
    and (student_id is null or student_id = public.current_student_id())
    and (access_tier = 'free' or public.student_has_tier(public.current_student_id(), 'premium'))
    and (program_id is null or public.student_in_program(public.current_student_id(), program_id))
  );
drop policy if exists assignments_select_mentor on public.assignments;
create policy assignments_select_mentor on public.assignments
  for select using (public.is_mentor() or public.is_admin());
drop policy if exists assignments_admin on public.assignments;
create policy assignments_admin on public.assignments
  for all using (public.is_admin()) with check (public.is_admin());

-- submissions
drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions
  for select using (
    student_id = public.current_student_id()
    or public.is_assigned_mentor(student_id)
    or public.is_admin()
  );
drop policy if exists submissions_insert on public.submissions;
create policy submissions_insert on public.submissions
  for insert with check (
    student_id = public.current_student_id()
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id
        and a.status = 'published'
        and (a.student_id is null or a.student_id = public.current_student_id())
        and (a.access_tier = 'free' or public.student_has_tier(public.current_student_id(), 'premium'))
        and (a.program_id is null or public.student_in_program(public.current_student_id(), a.program_id))
    )
  );
drop policy if exists submissions_update_own on public.submissions;
create policy submissions_update_own on public.submissions
  for update using (student_id = public.current_student_id() and resubmission_allowed)
  with check (student_id = public.current_student_id());
drop policy if exists submissions_update_mentor on public.submissions;
create policy submissions_update_mentor on public.submissions
  for update using (public.is_assigned_mentor(student_id) or public.is_admin())
  with check (public.is_assigned_mentor(student_id) or public.is_admin());

drop policy if exists submission_files_select on public.submission_files;
create policy submission_files_select on public.submission_files
  for select using (
    exists (
      select 1 from public.submissions s
      where s.id = submission_id
        and (s.student_id = public.current_student_id() or public.is_assigned_mentor(s.student_id) or public.is_admin())
    )
  );
drop policy if exists submission_files_insert on public.submission_files;
create policy submission_files_insert on public.submission_files
  for insert with check (
    exists (
      select 1 from public.submissions s
      where s.id = submission_id and s.student_id = public.current_student_id()
    )
  );

-- evaluation criteria
drop policy if exists evaluation_criteria_select on public.evaluation_criteria;
create policy evaluation_criteria_select on public.evaluation_criteria
  for select to authenticated using (true);
drop policy if exists evaluation_criteria_admin on public.evaluation_criteria;
create policy evaluation_criteria_admin on public.evaluation_criteria
  for all using (public.is_admin()) with check (public.is_admin());

-- evaluations
drop policy if exists evaluations_select on public.evaluations;
create policy evaluations_select on public.evaluations
  for select using (
    public.is_admin()
    or mentor_id = public.current_mentor_id()
    or exists (
      select 1 from public.submissions s
      where s.id = submission_id and s.student_id = public.current_student_id()
    )
  );
drop policy if exists evaluations_insert_mentor on public.evaluations;
create policy evaluations_insert_mentor on public.evaluations
  for insert with check (
    mentor_id = public.current_mentor_id() and public.mentor_can_evaluate_submission(submission_id)
  );
drop policy if exists evaluations_update_mentor on public.evaluations;
create policy evaluations_update_mentor on public.evaluations
  for update using (mentor_id = public.current_mentor_id() or public.is_admin())
  with check (mentor_id = public.current_mentor_id() or public.is_admin());

drop policy if exists evaluation_scores_select on public.evaluation_scores;
create policy evaluation_scores_select on public.evaluation_scores
  for select using (
    exists (select 1 from public.evaluations e where e.id = evaluation_id)
  );
drop policy if exists evaluation_scores_write on public.evaluation_scores;
create policy evaluation_scores_write on public.evaluation_scores
  for all using (
    exists (select 1 from public.evaluations e where e.id = evaluation_id and e.mentor_id = public.current_mentor_id())
    or public.is_admin()
  ) with check (
    exists (select 1 from public.evaluations e where e.id = evaluation_id and e.mentor_id = public.current_mentor_id())
    or public.is_admin()
  );

-- sessions
drop policy if exists sessions_select on public.sessions;
create policy sessions_select on public.sessions
  for select using (
    public.is_admin() or mentor_id = public.current_mentor_id()
    or public.is_session_participant(id)
  );
drop policy if exists sessions_mentor_write on public.sessions;
create policy sessions_mentor_write on public.sessions
  for all using (mentor_id = public.current_mentor_id() or public.is_admin())
  with check (mentor_id = public.current_mentor_id() or public.is_admin());

drop policy if exists session_participants_select on public.session_participants;
create policy session_participants_select on public.session_participants
  for select using (
    public.is_admin()
    or student_id = public.current_student_id()
    or public.mentor_owns_session(session_id)
  );
drop policy if exists session_participants_write on public.session_participants;
create policy session_participants_write on public.session_participants
  for all using (
    public.is_admin()
    or public.mentor_owns_session(session_id)
  ) with check (
    public.is_admin()
    or public.mentor_owns_session(session_id)
  );

drop policy if exists session_requests_select on public.session_requests;
create policy session_requests_select on public.session_requests
  for select using (
    public.is_admin()
    or student_id = public.current_student_id()
    or mentor_id = public.current_mentor_id()
    or (mentor_id is null and public.is_assigned_mentor(student_id))
  );
drop policy if exists session_requests_insert on public.session_requests;
create policy session_requests_insert on public.session_requests
  for insert with check (student_id = public.current_student_id());
drop policy if exists session_requests_update on public.session_requests;
create policy session_requests_update on public.session_requests
  for update using (
    public.is_admin() or mentor_id = public.current_mentor_id() or student_id = public.current_student_id()
  ) with check (
    public.is_admin() or mentor_id = public.current_mentor_id() or student_id = public.current_student_id()
  );

drop policy if exists mentor_availability_select on public.mentor_availability;
create policy mentor_availability_select on public.mentor_availability
  for select to authenticated using (true);
drop policy if exists mentor_availability_write on public.mentor_availability;
create policy mentor_availability_write on public.mentor_availability
  for all using (mentor_id = public.current_mentor_id() or public.is_admin())
  with check (mentor_id = public.current_mentor_id() or public.is_admin());

-- messages
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages
  for select using (
    public.is_admin()
    or student_id = public.current_student_id()
    or mentor_id = public.current_mentor_id()
  );
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
  for insert with check (
    sender_id = auth.uid()
    and (
      (student_id = public.current_student_id() and mentor_id is not null)
      or mentor_id = public.current_mentor_id()
    )
  );
drop policy if exists messages_update_read on public.messages;
create policy messages_update_read on public.messages
  for update using (
    student_id = public.current_student_id() or mentor_id = public.current_mentor_id()
  ) with check (true);

-- mentor notes: private to the mentor
drop policy if exists mentor_notes_select on public.mentor_notes;
create policy mentor_notes_select on public.mentor_notes
  for select using (mentor_id = public.current_mentor_id() or public.is_admin());
drop policy if exists mentor_notes_write on public.mentor_notes;
create policy mentor_notes_write on public.mentor_notes
  for all using (mentor_id = public.current_mentor_id() or public.is_admin())
  with check (mentor_id = public.current_mentor_id() or public.is_admin());

-- notifications
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- announcements
drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements
  for select using (
    public.is_admin() or public.is_mentor()
    or (published and (program_id is null or public.student_in_program(public.current_student_id(), program_id)))
  );
drop policy if exists announcements_admin on public.announcements;
create policy announcements_admin on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());

-- resources
drop policy if exists resources_select on public.resources;
create policy resources_select on public.resources
  for select to authenticated using (
    public.is_admin() or public.is_mentor()
    or (access_tier = 'free' or public.student_has_tier(public.current_student_id(), 'premium'))
  );
drop policy if exists resources_admin on public.resources;
create policy resources_admin on public.resources
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 9. Seed: programmes, criteria, roadmaps, resources, starter assignments
-- ---------------------------------------------------------------------------
insert into public.programs (slug, name, tier, tagline, description, price_paise, duration_days, features, evaluation_quota, session_quota, mentor_support, sort_order)
values
  ('free', 'Free Mentorship', 'free', 'Foundation access for every candidate',
   'A structured SSB roadmap, selected practice material and group announcements. No personal mentor allocation.',
   0, null,
   '["Basic SSB preparation roadmap","General preparation instructions","Selected psychology practice material","Basic GTO and interview resources","Group announcements and webinars","Self-assessment activities"]'::jsonb,
   null, null, false, 0),
  ('premium-starter', 'Premium Starter', 'premium', '30 days of personal mentoring',
   'A dedicated mentor, individual evaluation of your practice work and scheduled one-to-one sessions.',
   199900, 30,
   '["Dedicated mentor allocation","Personalised preparation roadmap","Individual assignment evaluation","Two one-to-one sessions","Priority doubt resolution"]'::jsonb,
   4, 2, true, 1),
  ('premium-complete', 'Premium Complete', 'premium', '90 days of full mentorship',
   'The complete mentorship cycle: psychology, GTO and interview evaluation, mock SSB and a written improvement plan.',
   499900, 90,
   '["Everything in Premium Starter","Psychology response evaluation (TAT, WAT, SRT, SDT)","GTO and lecturette guidance","PIQ analysis and interview practice","Six one-to-one sessions","Mock SSB assessment","Written improvement plan"]'::jsonb,
   12, 6, true, 2),
  ('premium-extended', 'Premium Extended', 'premium', '180 days of extended mentoring',
   'Extended preparation for candidates targeting a later SSB batch, including repeat mock assessments.',
   899900, 180,
   '["Everything in Premium Complete","Twelve one-to-one sessions","Two mock SSB assessments","Progress reviews every 30 days","Mentor follow-ups until your SSB date"]'::jsonb,
   24, 12, true, 3)
on conflict (slug) do nothing;

insert into public.evaluation_criteria (category, key, label, description, position) values
  ('tat', 'relevance', 'Story relevance', 'The story responds to the situation shown in the picture.', 1),
  ('tat', 'structure', 'Structure', 'Clear beginning, development and resolution.', 2),
  ('tat', 'clarity', 'Clarity', 'Simple, readable narration with a consistent hero.', 3),
  ('tat', 'action', 'Response to situation', 'The hero acts with initiative and responsibility.', 4),
  ('wat', 'relevance', 'Relevance', 'The sentence matches the word and the situation it implies.', 1),
  ('wat', 'clarity', 'Clarity', 'Short, direct and grammatically clear expression.', 2),
  ('wat', 'natural', 'Natural expression', 'Sounds like a real officer response, not a slogan.', 3),
  ('wat', 'completion', 'Completion', 'All words attempted within the time limit.', 4),
  ('srt', 'practicality', 'Practicality', 'The reaction is realistic and achievable in the situation.', 1),
  ('srt', 'clarity', 'Clarity', 'The response is specific and unambiguous.', 2),
  ('srt', 'prioritisation', 'Prioritisation', 'Immediate risk is handled before secondary concerns.', 3),
  ('srt', 'decision', 'Decision-making', 'A clear decision is taken and followed through.', 4),
  ('sdt', 'self_awareness', 'Self-awareness', 'Accurate understanding of own strengths and limits.', 1),
  ('sdt', 'consistency', 'Consistency', 'Responses agree with each other and with the PIQ.', 2),
  ('sdt', 'completeness', 'Completeness', 'All sections answered with specific examples.', 3),
  ('sdt', 'growth', 'Growth orientation', 'Evidence of learning from past attempts.', 4),
  ('gd', 'communication', 'Communication', 'Ideas are expressed clearly and briefly.', 1),
  ('gd', 'listening', 'Listening', 'Builds on other participants instead of repeating.', 2),
  ('gd', 'participation', 'Participation', 'Contributes consistently without dominating.', 3),
  ('gd', 'reasoning', 'Reasoning', 'Arguments are supported by facts and structure.', 4),
  ('gpe', 'identification', 'Problem identification', 'Reads the model and lists the real problems.', 1),
  ('gpe', 'planning', 'Planning', 'Resources, time and sequence are planned.', 2),
  ('gpe', 'prioritisation', 'Prioritisation', 'Critical problems are tackled first.', 3),
  ('gpe', 'cooperation', 'Cooperation', 'Uses the group and delegates clearly.', 4),
  ('lecturette', 'structure', 'Structure', 'Opening, three points and a close.', 1),
  ('lecturette', 'confidence', 'Confidence', 'Steady posture, eye contact and voice.', 2),
  ('lecturette', 'fluency', 'Fluency', 'Few pauses, no reading, natural vocabulary.', 3),
  ('lecturette', 'time', 'Time management', 'Fits the three-minute window.', 4),
  ('pi', 'clarity', 'Clarity', 'Answers the question that was asked.', 1),
  ('pi', 'authenticity', 'Authenticity', 'Consistent with PIQ and life history.', 2),
  ('pi', 'self_awareness', 'Self-awareness', 'Knows strengths, weaknesses and reasons.', 3),
  ('pi', 'consistency', 'Consistency', 'Same story across the interview.', 4),
  ('mock', 'psychology', 'Psychology observations', 'Quality of TAT, WAT, SRT and SDT responses.', 1),
  ('mock', 'gto', 'GTO observations', 'Group discussion, GPE and task behaviour.', 2),
  ('mock', 'interview', 'Interview observations', 'PIQ-based interview performance.', 3),
  ('mock', 'overall', 'Overall impression', 'Readiness, attitude and improvement areas.', 4)
on conflict (category, key) do nothing;

insert into public.roadmaps (program_id, title, description)
select id, 'Free preparation roadmap', 'The foundational SSB sequence available to every registered candidate.'
from public.programs where slug = 'free'
on conflict (program_id) do nothing;

insert into public.roadmaps (program_id, title, description)
select id, 'Premium preparation roadmap', 'The full mentorship sequence with mentor evaluation at every stage.'
from public.programs where slug = 'premium-complete'
on conflict (program_id) do nothing;

with r as (select rm.id from public.roadmaps rm join public.programs p on p.id = rm.program_id where p.slug = 'free')
insert into public.roadmap_steps (roadmap_id, module, title, description, estimated_minutes, position)
select r.id, v.module, v.title, v.description, v.minutes, v.position
from r, (values
  ('Foundation', 'Know the SSB procedure', 'Day 1 to Day 5: screening, psychology, GTO and personal interview. Understand what each assessor looks for.', 45, 1),
  ('Foundation', 'Build your PIQ file', 'Collect certificates, achievements, hobbies and family details. Your PIQ drives the interview.', 60, 2),
  ('Psychology', 'TAT: twelve stories', 'Write one story per picture in four minutes. Focus on a consistent hero who acts.', 50, 3),
  ('Psychology', 'WAT: sixty words', 'Fifteen seconds per word. Short, positive, practical sentences.', 30, 4),
  ('Psychology', 'SRT: sixty situations', 'Thirty seconds per situation. Decide, act and record the outcome.', 40, 5),
  ('GTO', 'Group discussion basics', 'Practise entering a discussion, building on others and summarising.', 45, 6),
  ('Interview', 'Personal interview questions', 'Prepare honest answers on academics, family, hobbies and SSB motivation.', 45, 7),
  ('Final', 'Self-review', 'Review your practice sheets and list three improvements for the next week.', 30, 8)
) as v(module, title, description, minutes, position)
on conflict do nothing;

with r as (select rm.id from public.roadmaps rm join public.programs p on p.id = rm.program_id where p.slug = 'premium-complete')
insert into public.roadmap_steps (roadmap_id, module, title, description, estimated_minutes, position)
select r.id, v.module, v.title, v.description, v.minutes, v.position
from r, (values
  ('Foundation', 'Orientation session with your mentor', 'Your mentor maps your attempt history, target date and weak areas into a personal plan.', 60, 1),
  ('Foundation', 'PIQ audit', 'Your mentor reviews the PIQ line by line and flags inconsistencies.', 45, 2),
  ('Psychology', 'TAT: evaluated practice', 'Submit two TAT sets. Your mentor evaluates relevance, structure and response.', 90, 3),
  ('Psychology', 'WAT: evaluated practice', 'Submit a full WAT sheet for evaluation of relevance and natural expression.', 40, 4),
  ('Psychology', 'SRT: evaluated practice', 'Submit one SRT set. Evaluation covers practicality, prioritisation and decisions.', 50, 5),
  ('Psychology', 'SDT and self-description', 'Write the self-description and review it with your mentor for consistency.', 45, 6),
  ('GTO', 'Group discussion and GPE', 'Practise GD and GPE; your mentor observes communication, planning and cooperation.', 90, 7),
  ('GTO', 'PGT, HGT and command task', 'Model-based tasks with a written plan reviewed by your mentor.', 90, 8),
  ('GTO', 'Lecturette practice', 'Record a three-minute lecturette. Evaluation covers structure, confidence and time.', 45, 9),
  ('Interview', 'PIQ-based mock interview', 'A full mock interview with written feedback and a follow-up plan.', 60, 10),
  ('Interview', 'Rapid-fire and stress questions', 'Practise keeping composure and consistency under pressure.', 45, 11),
  ('Personality', 'Communication and initiative plan', 'Two-week plan for speaking practice and small initiatives.', 30, 12),
  ('Final', 'Full mock SSB', 'All three assessor stages in one cycle with a consolidated report.', 240, 13),
  ('Final', 'Improvement plan and review', 'Your mentor writes the final improvement plan and schedules a review session.', 60, 14)
) as v(module, title, description, minutes, position)
on conflict do nothing;

insert into public.resources (program_id, title, description, url, category, access_tier, position)
select id, 'SSB procedure overview', 'What happens on each of the five SSB days.', '/ssb', 'foundation', 'free', 1
from public.programs where slug = 'free'
on conflict do nothing;
insert into public.resources (program_id, title, description, url, category, access_tier, position)
select id, 'PPDT practice sets', 'Ten practice pictures with the timed PPDT runner.', '/ppdt', 'psychology', 'free', 2
from public.programs where slug = 'free'
on conflict do nothing;
insert into public.resources (program_id, title, description, url, category, access_tier, position)
select id, 'TAT practice sets', 'Twenty-five picture sets with the four-minute timer.', '/tat', 'psychology', 'free', 3
from public.programs where slug = 'free'
on conflict do nothing;
insert into public.resources (program_id, title, description, url, category, access_tier, position)
select id, 'WAT practice sets', 'Twenty-one word sets with the fifteen-second timer.', '/wat', 'psychology', 'free', 4
from public.programs where slug = 'free'
on conflict do nothing;
insert into public.resources (program_id, title, description, url, category, access_tier, position)
select id, 'SRT practice sets', 'Sixty situations in thirty minutes.', '/srt', 'psychology', 'free', 5
from public.programs where slug = 'free'
on conflict do nothing;
insert into public.resources (program_id, title, description, url, category, access_tier, position)
select id, 'Daily SSB drills', 'Current-affairs and personality drills for each day.', '/dossier', 'foundation', 'premium', 6
from public.programs where slug = 'premium-complete'
on conflict do nothing;

insert into public.assignments (program_id, title, category, instructions, access_tier, due_at, status)
select id, 'Write your PIQ draft', 'foundation',
  'Draft the ten PIQ columns in a document: name, age, education, family, hobbies, achievements, strengths, weaknesses, motivation for the armed forces and SSB attempt history. Submit the document as a PDF or paste the text.',
  'free', now() + interval '7 days', 'published'
from public.programs where slug = 'free'
on conflict do nothing;
insert into public.assignments (program_id, title, category, instructions, access_tier, due_at, status)
select id, 'Complete one TAT set and submit two stories', 'psychology',
  'Run a TAT set from the practice module, then write out two of your stories in full. Submit them as text or a PDF.',
  'free', now() + interval '7 days', 'published'
from public.programs where slug = 'free'
on conflict do nothing;
insert into public.assignments (program_id, title, category, instructions, access_tier, due_at, status)
select id, 'Record a three-minute lecturette', 'gto',
  'Choose a topic you know well. Record a three-minute lecturette and submit the video or audio file with a one-paragraph self-review.',
  'premium', now() + interval '10 days', 'published'
from public.programs where slug = 'premium-complete'
on conflict do nothing;
insert into public.assignments (program_id, title, category, instructions, access_tier, due_at, status)
select id, 'Write your self-description (SDT)', 'psychology',
  'Write the self-description in the first person: parents, friends and teachers would describe you, your strengths and weaknesses. Your mentor will review it for consistency with your PIQ.',
  'premium', now() + interval '10 days', 'published'
from public.programs where slug = 'premium-complete'
on conflict do nothing;

-- Free programme for every existing student (trigger covers new ones).
select public.activate_free_programme(id) from public.students;

commit;
