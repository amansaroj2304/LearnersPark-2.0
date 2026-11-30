-- Payments paused: the mentorship programme is free for every candidate.
-- Premium programme rows are retained for a future paid launch but hidden
-- from public listings, and every assignment is available to all students.

update public.programs
set is_active = false
where tier = 'premium';

update public.assignments
set access_tier = 'free'
where access_tier <> 'free';
