-- 0014 · NDA written examination is open (no longer Coming Soon)
-- Run after 0012 (and 0013 for batches). Additive, safe to re-run.
--
-- Only the status and the module list change. No content, tests, counts or
-- scores are added: every module is listed as "Opening soon" until real,
-- verified material is published.

begin;

update public.written_examinations
   set status = 'active',
       enabled_modules = '["overview","eligibility","syllabus","pattern","study_material","practice_questions","previous_year","mock_tests","current_affairs","analytics"]'::jsonb,
       updated_at = now()
 where slug = 'nda';

commit;
