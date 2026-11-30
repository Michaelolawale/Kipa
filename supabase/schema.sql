-- KIPA schema (v2). Table and column names match lib/db/tables.ts.
-- Text ids keep the demo ids readable (S1, B1, E1 ...).
--
-- DEMO ONLY: row-level security allows the anon role full access so the
-- prototype runs without sign-in. Before any real pilot, replace these policies
-- with authenticated, role-based policies. Student data must never be public.

create table schools (
  id text primary key,
  name text not null unique,
  region text not null,
  is_demo boolean not null default true,
  created_at timestamptz not null default clock_timestamp()
);

create table students (
  id text primary key,
  school_id text not null references schools(id),
  code text not null,
  is_demo boolean not null default true,
  created_at timestamptz not null default clock_timestamp(),
  unique (school_id, code)
);

create table textbook_requests (
  id text primary key,
  school_id text not null references schools(id),
  title text not null,
  quantity integer not null check (quantity >= 1),
  fulfilled integer not null default 0 check (fulfilled >= 0),
  created_at timestamptz not null default clock_timestamp()
);

create table textbooks (
  id text primary key,
  qr_code text not null unique,
  title text not null,
  holder_school_id text not null references schools(id),
  status text not null check (status in ('available', 'in_repair', 'retired')),
  grade text check (grade in ('A', 'B', 'C', 'D')),
  created_at timestamptz not null default clock_timestamp()
);

create table textbook_events (
  id text primary key,
  type text not null check (type in ('register', 'transfer', 'grade')),
  book_id text not null references textbooks(id),
  from_school_id text references schools(id),
  to_school_id text references schools(id),
  grade text check (grade in ('A', 'B', 'C', 'D')),
  request_id text references textbook_requests(id),
  at timestamptz not null,
  created_at timestamptz not null default clock_timestamp()
);

create table student_metrics (
  student_id text primary key references students(id),
  attendance_pct real not null check (attendance_pct between 0 and 100),
  grade_change real not null,
  absences integer not null check (absences >= 0),
  school_changes integer not null check (school_changes >= 0),
  created_at timestamptz not null default clock_timestamp()
);

create table interventions (
  id text primary key,
  student_id text not null references students(id),
  action text not null check (length(trim(action)) > 0),
  status text not null check (status in ('open', 'in_progress', 'closed')),
  at timestamptz not null,
  created_at timestamptz not null default clock_timestamp()
);

-- Demo policies (see warning at top).
alter table schools enable row level security;
alter table students enable row level security;
alter table textbook_requests enable row level security;
alter table textbooks enable row level security;
alter table textbook_events enable row level security;
alter table student_metrics enable row level security;
alter table interventions enable row level security;

create policy "demo anon access" on schools for all to anon using (true) with check (true);
create policy "demo anon access" on students for all to anon using (true) with check (true);
create policy "demo anon access" on textbook_requests for all to anon using (true) with check (true);
create policy "demo anon access" on textbooks for all to anon using (true) with check (true);
create policy "demo anon access" on textbook_events for all to anon using (true) with check (true);
create policy "demo anon access" on student_metrics for all to anon using (true) with check (true);
create policy "demo anon access" on interventions for all to anon using (true) with check (true);
