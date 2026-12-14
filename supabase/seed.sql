-- Sample data: the demo manager, 4 sample employees and 12 use cases in 5 departments.
-- Run AFTER supabase/migrations/001_schema_and_security.sql, in the Supabase SQL editor.
-- Safe to run twice (fixed ids + "on conflict do nothing").
--
-- Demo manager (shown on the login page, see src/lib/constants.js):
--   manager@demo.com / DemoManager123!
-- Sample employees (password for all: SampleUser123!):
--   ana@demo.com, marko@demo.com, elena@demo.com, stefan@demo.com
--
-- If logging in as the demo manager ever fails, create the user instead in
-- Authentication -> Users -> Add user (with "Auto Confirm User"), then run:
--   update public.profiles set role = 'manager', full_name = 'Demo Manager'
--   where id = (select id from auth.users where email = 'manager@demo.com');

-- -------------------------------------------------------------------------
-- Users (the on_auth_user_created trigger creates their profiles)
-- -------------------------------------------------------------------------
with new_users (id, email, password, full_name) as (
  values
    ('11111111-1111-4111-8111-111111111111'::uuid, 'manager@demo.com', 'DemoManager123!', 'Demo Manager'),
    ('22222222-2222-4222-8222-222222222201'::uuid, 'ana@demo.com',     'SampleUser123!',  'Ana Petrovska'),
    ('22222222-2222-4222-8222-222222222202'::uuid, 'marko@demo.com',   'SampleUser123!',  'Marko Nikolov'),
    ('22222222-2222-4222-8222-222222222203'::uuid, 'elena@demo.com',   'SampleUser123!',  'Elena Stojanova'),
    ('22222222-2222-4222-8222-222222222204'::uuid, 'stefan@demo.com',  'SampleUser123!',  'Stefan Trajkov')
)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
  extensions.crypt(password, extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', full_name), now(), now(),
  '', '', '', ''
from new_users
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.id in (
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222201',
  '22222222-2222-4222-8222-222222222202',
  '22222222-2222-4222-8222-222222222203',
  '22222222-2222-4222-8222-222222222204'
)
and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

-- -------------------------------------------------------------------------
-- Profiles: manager role and departments (done here, as postgres, never from the app)
-- -------------------------------------------------------------------------
update public.profiles set role = 'manager'
where id = '11111111-1111-4111-8111-111111111111';

update public.profiles p set department_id = d.id
from (values
  ('11111111-1111-4111-8111-111111111111'::uuid, 'IT'),
  ('22222222-2222-4222-8222-222222222201'::uuid, 'Marketing'),
  ('22222222-2222-4222-8222-222222222202'::uuid, 'Sales'),
  ('22222222-2222-4222-8222-222222222203'::uuid, 'Finance'),
  ('22222222-2222-4222-8222-222222222204'::uuid, 'HR')
) as v(user_id, dept)
join public.departments d on d.name = v.dept
where p.id = v.user_id;

-- -------------------------------------------------------------------------
-- Use cases (12, in all 5 departments, all statuses)
-- -------------------------------------------------------------------------
insert into public.use_cases
  (id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at)
select v.id, v.user_id, v.title, v.problem, v.ai_tool, d.id, v.hours, v.status, v.comment, now() - v.age
from (values
  ('33333333-3333-4333-8333-333333333301'::uuid, '22222222-2222-4222-8222-222222222201'::uuid,
   'Social media post drafts', 'Writing weekly LinkedIn and Instagram posts took most of Monday morning.',
   'ChatGPT', 'Marketing', 3.0, 'In use', 'Great, keep a human check before posting.', interval '30 days'),
  ('33333333-3333-4333-8333-333333333302'::uuid, '22222222-2222-4222-8222-222222222201'::uuid,
   'Campaign report summaries', 'Turning ad platform exports into a one-page summary for the team.',
   'Claude', 'Marketing', 2.0, 'In use', null, interval '25 days'),
  ('33333333-3333-4333-8333-333333333303'::uuid, '22222222-2222-4222-8222-222222222201'::uuid,
   'Blog image ideas', 'Coming up with image concepts for blog posts.',
   'Gemini', 'Marketing', 1.0, 'Idea', null, interval '3 days'),
  ('33333333-3333-4333-8333-333333333304'::uuid, '22222222-2222-4222-8222-222222222202'::uuid,
   'Follow-up emails after calls', 'Writing personal follow-up emails after every sales call.',
   'ChatGPT', 'Sales', 4.0, 'In use', 'Very useful, share the prompt with the team.', interval '28 days'),
  ('33333333-3333-4333-8333-333333333305'::uuid, '22222222-2222-4222-8222-222222222202'::uuid,
   'Lead research before meetings', 'Collecting background about a company before the first meeting.',
   'Copilot', 'Sales', 2.5, 'Testing', 'Check that the facts are correct before using them.', interval '12 days'),
  ('33333333-3333-4333-8333-333333333306'::uuid, '22222222-2222-4222-8222-222222222202'::uuid,
   'Automatic CRM notes', 'Typing call notes into the CRM by hand.',
   'Other', 'Sales', 3.0, 'Rejected', 'The tool stores call data outside the EU, so we cannot use it.', interval '20 days'),
  ('33333333-3333-4333-8333-333333333307'::uuid, '22222222-2222-4222-8222-222222222203'::uuid,
   'Excel formula help', 'Building complex formulas for the monthly reports.',
   'Copilot', 'Finance', 2.0, 'In use', null, interval '26 days'),
  ('33333333-3333-4333-8333-333333333308'::uuid, '22222222-2222-4222-8222-222222222203'::uuid,
   'Invoice data extraction', 'Copying amounts and dates from PDF invoices into the spreadsheet.',
   'Claude', 'Finance', 5.0, 'Testing', null, interval '8 days'),
  ('33333333-3333-4333-8333-333333333309'::uuid, '22222222-2222-4222-8222-222222222204'::uuid,
   'Job description drafts', 'Writing a new job description for every open position.',
   'ChatGPT', 'HR', 1.5, 'In use', 'Good. Please use the company tone of voice guide.', interval '22 days'),
  ('33333333-3333-4333-8333-333333333310'::uuid, '22222222-2222-4222-8222-222222222204'::uuid,
   'Answering policy questions', 'Employees ask the same questions about leave and benefits every week.',
   'Claude', 'HR', 3.0, 'Idea', null, interval '2 days'),
  ('33333333-3333-4333-8333-333333333311'::uuid, '11111111-1111-4111-8111-111111111111'::uuid,
   'Code review suggestions', 'Reviewing small pull requests for internal scripts.',
   'Copilot', 'IT', 4.0, 'In use', null, interval '18 days'),
  ('33333333-3333-4333-8333-333333333312'::uuid, '11111111-1111-4111-8111-111111111111'::uuid,
   'Helpdesk ticket replies', 'Writing first replies to common helpdesk tickets.',
   'Gemini', 'IT', 2.0, 'Testing', null, interval '6 days')
) as v(id, user_id, title, problem, ai_tool, dept, hours, status, comment, age)
join public.departments d on d.name = v.dept
on conflict (id) do nothing;

-- Expected dashboard numbers with only this sample data:
--   Hours saved per week (In use): 3 + 2 + 4 + 2 + 1.5 + 4 = 16.5 h
--   Per status: Idea 2, Testing 3, In use 6, Rejected 1
--   Hours by department (In use): Marketing 5, IT 4, Sales 4, Finance 2, HR 1.5
--   Most used tools: ChatGPT 3, Claude 3, Copilot 3, Gemini 2, Other 1
