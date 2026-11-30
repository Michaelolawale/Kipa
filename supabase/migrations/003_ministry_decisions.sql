-- Migration 003: ministry decisions. Run after 002_auth_rbac.sql.
-- Decisions are an audit trail: rows are inserted and never edited or deleted.

create table ministry_decisions (
  id text primary key,
  kind text not null check (kind in ('region', 'transfer')),
  subject text not null,
  outcome text not null check (outcome in ('approved', 'deferred')),
  response text,
  note text,
  at timestamptz not null,
  created_at timestamptz not null default clock_timestamp()
);

alter table ministry_decisions enable row level security;
create policy "ministry decisions read" on ministry_decisions for select to authenticated
  using (kipa_role() = 'ministry');
create policy "ministry decisions insert" on ministry_decisions for insert to authenticated
  with check (kipa_role() = 'ministry');
