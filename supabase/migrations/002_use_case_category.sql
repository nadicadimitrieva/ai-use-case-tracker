-- Stretch goal 1: auto-categorization.
-- Adds use_cases.category. The value is chosen by the Edge Function
-- "categorize-use-case" (an LLM) right after a use case is created or edited.
-- Run this file once in the Supabase SQL editor, after 001.

alter table public.use_cases
  add column category text
  check (category in ('Writing', 'Analysis', 'Customer support', 'Coding', 'Research', 'Automation', 'Other'));

-- Categories for the sample use cases from seed.sql (no-op if they don't exist),
-- so the dashboard shows real numbers right away.
update public.use_cases u set category = v.category
from (values
  ('33333333-3333-4333-8333-333333333301'::uuid, 'Writing'),
  ('33333333-3333-4333-8333-333333333302'::uuid, 'Analysis'),
  ('33333333-3333-4333-8333-333333333303'::uuid, 'Writing'),
  ('33333333-3333-4333-8333-333333333304'::uuid, 'Writing'),
  ('33333333-3333-4333-8333-333333333305'::uuid, 'Research'),
  ('33333333-3333-4333-8333-333333333306'::uuid, 'Automation'),
  ('33333333-3333-4333-8333-333333333307'::uuid, 'Analysis'),
  ('33333333-3333-4333-8333-333333333308'::uuid, 'Automation'),
  ('33333333-3333-4333-8333-333333333309'::uuid, 'Writing'),
  ('33333333-3333-4333-8333-333333333310'::uuid, 'Customer support'),
  ('33333333-3333-4333-8333-333333333311'::uuid, 'Coding'),
  ('33333333-3333-4333-8333-333333333312'::uuid, 'Customer support')
) as v(id, category)
where u.id = v.id;
