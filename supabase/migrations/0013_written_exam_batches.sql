-- 0013 · Written Examination batches (NDA batch "Sierra 20" and future batches)
-- Run after 0002 (students, is_admin) and 0012 (written_examinations).
-- Additive only, safe to re-run.
--
-- Batches can open for registration while the examination is still Coming Soon:
-- registration is not an examination resource, and the batch dashboard only
-- shows what is actually available (no questions, tests or scores yet).
--
-- Visibility:
--   * exam_batches: readable by everyone (name, schedule, seats left).
--   * exam_batch_enrolments: a student sees and creates only their own row;
--     administrators see and manage all rows.

begin;

create table if not exists public.exam_batches (
  id                  uuid primary key default gen_random_uuid(),
  examination_slug    text not null check (examination_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  slug                text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name                text not null check (char_length(name) between 2 and 60),
  description         text check (description is null or char_length(description) <= 800),
  starts_on           date,
  registration_status text not null default 'open'
                      check (registration_status in ('open', 'closed')),
  capacity            int check (capacity is null or capacity > 0),
  sort_order          int not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists exam_batches_exam_idx
  on public.exam_batches (examination_slug, sort_order, created_at);

create table if not exists public.exam_batch_enrolments (
  id             uuid primary key default gen_random_uuid(),
  batch_id       uuid not null references public.exam_batches(id) on delete cascade,
  student_id     uuid not null references public.students(id) on delete cascade,
  full_name      text not null check (char_length(full_name) between 2 and 80),
  mobile         text check (mobile is null or mobile ~ '^[0-9]{10}$'),
  date_of_birth  date,
  current_status text check (current_status is null or char_length(current_status) <= 40),
  status         text not null default 'registered'
                 check (status in ('registered', 'cancelled')),
  enrolled_at    timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (batch_id, student_id)
);
create index if not exists exam_batch_enrolments_student_idx
  on public.exam_batch_enrolments (student_id);

drop trigger if exists exam_batches_touch on public.exam_batches;
create trigger exam_batches_touch before update on public.exam_batches
  for each row execute function public.touch_updated_at();

drop trigger if exists exam_batch_enrolments_touch on public.exam_batch_enrolments;
create trigger exam_batch_enrolments_touch before update on public.exam_batch_enrolments
  for each row execute function public.touch_updated_at();

-- Capacity and registration-window check, enforced in the database.
create or replace function public.exam_batch_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.exam_batches;
  taken int;
begin
  select * into b from public.exam_batches where id = new.batch_id;
  if not found then
    raise exception 'BATCH_NOT_FOUND';
  end if;
  if new.status = 'registered' and b.registration_status <> 'open' then
    raise exception 'BATCH_CLOSED';
  end if;
  if new.status = 'registered' and b.capacity is not null then
    select count(*) into taken
    from public.exam_batch_enrolments
    where batch_id = new.batch_id and status = 'registered' and id <> new.id;
    if taken >= b.capacity then
      raise exception 'BATCH_FULL';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists exam_batch_enrolments_guard on public.exam_batch_enrolments;
create trigger exam_batch_enrolments_guard
  before insert or update on public.exam_batch_enrolments
  for each row execute function public.exam_batch_guard();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.exam_batches           enable row level security;
alter table public.exam_batch_enrolments  enable row level security;

drop policy if exists exam_batches_read on public.exam_batches;
create policy exam_batches_read on public.exam_batches
  for select to anon, authenticated using (true);

drop policy if exists exam_batches_admin on public.exam_batches;
create policy exam_batches_admin on public.exam_batches
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists exam_enrolments_own_read on public.exam_batch_enrolments;
create policy exam_enrolments_own_read on public.exam_batch_enrolments
  for select to authenticated
  using (student_id in (select id from public.students where user_id = auth.uid()));

drop policy if exists exam_enrolments_own_insert on public.exam_batch_enrolments;
create policy exam_enrolments_own_insert on public.exam_batch_enrolments
  for insert to authenticated
  with check (student_id in (select id from public.students where user_id = auth.uid()));

drop policy if exists exam_enrolments_own_update on public.exam_batch_enrolments;
create policy exam_enrolments_own_update on public.exam_batch_enrolments
  for update to authenticated
  using (student_id in (select id from public.students where user_id = auth.uid()))
  with check (student_id in (select id from public.students where user_id = auth.uid()));

drop policy if exists exam_enrolments_admin on public.exam_batch_enrolments;
create policy exam_enrolments_admin on public.exam_batch_enrolments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Seed: NDA batch "Sierra 20", registration open.
-- ---------------------------------------------------------------------------
insert into public.exam_batches (examination_slug, slug, name, description, registration_status, sort_order)
values (
  'nda', 'sierra-20', 'Sierra 20',
  'The first NDA written examination preparation batch. Register now to secure your seat; your batch dashboard opens as soon as the first resources are published.',
  'open', 1
)
on conflict (slug) do nothing;

commit;
