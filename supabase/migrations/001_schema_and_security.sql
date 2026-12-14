-- AI Use-Case Tracker: schema, triggers and Row Level Security.
-- Run this whole file once in the Supabase SQL editor.
--
-- How the column rules are enforced
-- ---------------------------------
-- RLS decides WHICH ROWS a user may touch, not which columns. Options for
-- "employees may not change status / manager_comment / role":
--   1. Column privileges (REVOKE UPDATE (status) ...): works per database role, but
--      employees and managers are both the same role ("authenticated"), so it
--      would block managers too.
--   2. A SECURITY DEFINER function (RPC) that managers call to set status, plus
--      column privileges: secure, but every update must go through the function.
--   3. A BEFORE INSERT/UPDATE trigger that checks who is calling and rejects or
--      resets the protected columns. Normal .update() calls keep working.
-- We use option 3 (triggers). They only restrict requests that come through the
-- API (roles anon / authenticated). The SQL editor and the dashboard table editor
-- run as postgres, so you can still set a manager role by hand there.

-- =========================================================================
-- Tables
-- =========================================================================

create table public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null default '',
  department_id uuid references public.departments (id),
  role          text not null default 'employee' check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

create table public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        uuid not null references public.departments (id),
  hours_saved_per_week numeric not null default 0 check (hours_saved_per_week >= 0),
  status               text not null default 'Idea' check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index use_cases_user_id_idx on public.use_cases (user_id);
create index use_cases_department_id_idx on public.use_cases (department_id);

insert into public.departments (name) values
  ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT');

-- =========================================================================
-- Helper functions
-- =========================================================================

-- True when the logged-in user is a manager. SECURITY DEFINER so it can read
-- profiles without being blocked by (or looping through) the profiles RLS policy.
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'manager'
  );
$$;

-- True when the current request comes from the website/API (not the SQL editor).
create or replace function public.is_api_request()
returns boolean
language sql
stable
as $$
  select current_user in ('anon', 'authenticated');
$$;

-- =========================================================================
-- Triggers
-- =========================================================================

-- 1. Every new sign-up gets a profile with role 'employee'.
--    The role is never read from the sign-up data, so it cannot be chosen.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'employee');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Users can never change their own role through the API.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
as $$
begin
  if public.is_api_request() then
    if tg_op = 'INSERT' then
      new.role := 'employee';
    elsif new.role is distinct from old.role then
      raise exception 'You cannot change the role';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role
  before insert or update on public.profiles
  for each row execute function public.protect_profile_role();

-- 3. Column rules on use_cases.
create or replace function public.protect_use_case_columns()
returns trigger
language plpgsql
as $$
begin
  if not public.is_api_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- New use cases always start as Idea, without a comment, owned by the caller.
    new.user_id := auth.uid();
    new.status := 'Idea';
    new.manager_comment := null;
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'You cannot change the author of a use case';
  end if;

  if not public.is_manager() then
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only a manager can change status or manager comment';
    end if;
  elsif old.user_id <> auth.uid() then
    -- A manager reviewing someone else's use case may only change status and comment.
    if new.title is distinct from old.title
       or new.problem is distinct from old.problem
       or new.ai_tool is distinct from old.ai_tool
       or new.department_id is distinct from old.department_id
       or new.hours_saved_per_week is distinct from old.hours_saved_per_week then
      raise exception 'Managers can only change status and comment on other people''s use cases';
    end if;
  end if;

  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger use_cases_protect_columns
  before insert or update on public.use_cases
  for each row execute function public.protect_use_case_columns();

-- 4. updated_at is set on every change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger use_cases_set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();

-- =========================================================================
-- Row Level Security
-- =========================================================================

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- Table privileges for the API role (RLS below then limits the rows).
grant select on public.departments to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.use_cases to authenticated;

-- departments: every logged-in user can read them. Nobody can change them via the API.
create policy "Logged-in users can read departments"
  on public.departments for select
  to authenticated
  using (true);

-- profiles: you see your own profile; managers see all (to show author names).
create policy "Users read own profile, managers read all"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_manager());

-- You can edit your own profile (name, department). The role is guarded by a trigger.
create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- use_cases
create policy "Employees read own use cases, managers read all"
  on public.use_cases for select
  to authenticated
  using (user_id = auth.uid() or public.is_manager());

create policy "Users create their own use cases"
  on public.use_cases for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Owners and managers update use cases"
  on public.use_cases for update
  to authenticated
  using (user_id = auth.uid() or public.is_manager())
  with check (user_id = auth.uid() or public.is_manager());

create policy "Owners delete their own use cases"
  on public.use_cases for delete
  to authenticated
  using (user_id = auth.uid());
