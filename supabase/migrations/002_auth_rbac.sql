-- Migration 002: sign-in and role-based access.
-- Run after schema.sql in the Supabase SQL editor.
--
-- Roles:
--   ministry      sees and edits everything
--   school_admin  manages their own school's students, textbooks, requests and metrics
--   teacher       reads their own school and records interventions only
--
-- The database enforces these rules. The app's hidden buttons are only a convenience.
--
-- Creating accounts (no self sign-up):
--   1. In Supabase: Authentication > Users > Add user, with an email and password.
--   2. Copy the user's UUID, then run:
--      insert into profiles (id, full_name, role, school_id)
--      values ('<user uuid>', 'Ms Example', 'teacher', 'S1');
--      Use role 'ministry' with school_id null for ministry users.
--   3. Sign in as the ministry user first. If the database is empty, the app loads the demo data.

-- Remove the open demo policies from schema.sql.
drop policy if exists "demo anon access" on schools;
drop policy if exists "demo anon access" on students;
drop policy if exists "demo anon access" on textbook_requests;
drop policy if exists "demo anon access" on textbooks;
drop policy if exists "demo anon access" on textbook_events;
drop policy if exists "demo anon access" on student_metrics;
drop policy if exists "demo anon access" on interventions;

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('ministry', 'school_admin', 'teacher')),
  school_id text references schools(id),
  check (role = 'ministry' or school_id is not null)
);
alter table profiles enable row level security;
create policy "own profile read" on profiles for select to authenticated using (id = auth.uid());

-- Helper functions read the caller's profile. They run with definer rights so
-- policies can use them without recursing through profiles' own policy.
create or replace function kipa_role() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create or replace function kipa_school() returns text
language sql stable security definer set search_path = public as $$
  select school_id from profiles where id = auth.uid()
$$;

create or replace function kipa_student_school(sid text) returns text
language sql stable security definer set search_path = public as $$
  select school_id from students where id = sid
$$;

-- Schools: everyone signed in can read; only ministry changes them.
create policy "schools read" on schools for select to authenticated using (true);
create policy "schools ministry write" on schools for all to authenticated
  using (kipa_role() = 'ministry') with check (kipa_role() = 'ministry');

-- Students: ministry sees all; school staff see their own school only.
create policy "students read" on students for select to authenticated
  using (kipa_role() = 'ministry' or school_id = kipa_school());
create policy "students write" on students for all to authenticated
  using (kipa_role() = 'ministry' or (kipa_role() = 'school_admin' and school_id = kipa_school()))
  with check (kipa_role() = 'ministry' or (kipa_role() = 'school_admin' and school_id = kipa_school()));

-- Textbooks: read by the holding school; written by ministry or that school's admin.
create policy "textbooks read" on textbooks for select to authenticated
  using (kipa_role() = 'ministry' or holder_school_id = kipa_school());
create policy "textbooks write" on textbooks for all to authenticated
  using (kipa_role() = 'ministry' or (kipa_role() = 'school_admin' and holder_school_id = kipa_school()))
  with check (kipa_role() = 'ministry' or (kipa_role() = 'school_admin' and holder_school_id = kipa_school()));

-- Requests: a school sees and manages its own needs.
create policy "requests read" on textbook_requests for select to authenticated
  using (kipa_role() = 'ministry' or school_id = kipa_school());
create policy "requests write" on textbook_requests for all to authenticated
  using (kipa_role() = 'ministry' or (kipa_role() = 'school_admin' and school_id = kipa_school()))
  with check (kipa_role() = 'ministry' or (kipa_role() = 'school_admin' and school_id = kipa_school()));

-- Circulation events are append-only: there is deliberately no update or delete policy.
create policy "events read" on textbook_events for select to authenticated
  using (kipa_role() = 'ministry' or kipa_school() in (from_school_id, to_school_id));
create policy "events insert" on textbook_events for insert to authenticated
  with check (kipa_role() = 'ministry'
    or (kipa_role() = 'school_admin' and kipa_school() in (from_school_id, to_school_id)));

-- Retention metrics: staff of the student's school.
create policy "metrics read" on student_metrics for select to authenticated
  using (kipa_role() = 'ministry' or kipa_student_school(student_id) = kipa_school());
create policy "metrics write" on student_metrics for all to authenticated
  using (kipa_role() = 'ministry' or (kipa_role() = 'school_admin' and kipa_student_school(student_id) = kipa_school()))
  with check (kipa_role() = 'ministry' or (kipa_role() = 'school_admin' and kipa_student_school(student_id) = kipa_school()));

-- Interventions: teachers can record and update them for their own school's students.
create policy "interventions read" on interventions for select to authenticated
  using (kipa_role() = 'ministry' or kipa_student_school(student_id) = kipa_school());
create policy "interventions insert" on interventions for insert to authenticated
  with check (kipa_role() = 'ministry'
    or (kipa_role() in ('school_admin', 'teacher') and kipa_student_school(student_id) = kipa_school()));
create policy "interventions update" on interventions for update to authenticated
  using (kipa_role() = 'ministry'
    or (kipa_role() in ('school_admin', 'teacher') and kipa_student_school(student_id) = kipa_school()))
  with check (kipa_role() = 'ministry'
    or (kipa_role() in ('school_admin', 'teacher') and kipa_student_school(student_id) = kipa_school()));
