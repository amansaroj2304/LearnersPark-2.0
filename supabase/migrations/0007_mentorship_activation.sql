-- 0007: atomic subscription activation + private storage bucket for mentorship.

-- ---------------------------------------------------------------------------
-- 1. activate_subscription
--    The unique index on subscriptions is partial (status = 'active'), which
--    PostgREST upserts cannot use as a conflict target. This function performs
--    the upsert inside the database, so a re-purchase or a manual grant never
--    creates a duplicate active subscription and never overwrites history.
-- ---------------------------------------------------------------------------
create or replace function public.activate_subscription(
  p_student uuid,
  p_program uuid,
  p_source text default 'manual',
  p_expires timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_source not in ('free', 'razorpay', 'manual') then
    raise exception 'Unknown subscription source %', p_source;
  end if;

  insert into public.subscriptions (student_id, program_id, status, starts_at, expires_at, source)
  values (p_student, p_program, 'active', now(), p_expires, p_source)
  on conflict (student_id, program_id) where status = 'active'
  do update set
    starts_at  = now(),
    expires_at = excluded.expires_at,
    source     = excluded.source
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.activate_subscription(uuid, uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.activate_subscription(uuid, uuid, text, timestamptz) to service_role;

-- ---------------------------------------------------------------------------
-- 2. Private storage bucket for submissions and mentor attachments.
--    Files are served only through short-lived signed URLs generated with the
--    service role.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'mentorship',
  'mentorship',
  false,
  52428800,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/mp4',
    'audio/webm',
    'audio/wav',
    'audio/x-wav',
    'video/mp4',
    'video/webm',
    'text/plain'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
