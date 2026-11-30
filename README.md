# KIPA

Education Retention & Circular Resource Management Platform (SDG 4, SDG 12).

## Status

Scaffold only. Work is ordered by the MVP list in the concept doc:

- [ ] Dataset ingestion and Priority Risk Index (PRI) — `ml/`
- [ ] Ministry dashboard and regional map — `app/`
- [ ] School registration — `app/schools`, `supabase/schema.sql`
- [ ] Explainable student risk scores (rules-based demo)
- [ ] Teacher intervention workflow
- [ ] QR textbook inventory and transfers — `lib/qr`
- [ ] Resource impact calculations
- [ ] Sustainability lessons and quizzes

## Layout

```
app/          Next.js routes (ministry dashboard shell)
ml/           Python: PRI computation, tests
data/         Place the four source CSVs here (not committed)
supabase/     Postgres schema
lib/qr/       QR generation and scanning helpers
components/   Shared UI
```

## Setup

Frontend:
```
npm install
npm run dev
```

Analytics:
```
cd ml
pip install -r requirements.txt
pytest
```

## Open questions before the PRI is real

1. Confirm exact column names in each CSV, then update `COLUMN_MAP` in `ml/priority_index.py`.
2. Confirm the source (UNESCO UIS, World Bank, or other) for citation.
3. Decide whether LAYS is used as-is (higher is better, so it gets inverted) or replaced.
4. Weights (0.40 / 0.35 / 0.25) are starting values, not validated.

## Data honesty

The four datasets are country-level and historical. Student risk scores and textbook
circulation data are demonstration records and must be labelled as such in the UI.

## Database setup (Supabase)

1. Create a Supabase project.
2. In the SQL editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
4. Run `npm run dev`. On first load, an empty database is filled with the demo data.

Without these variables the app runs in demo mode, and changes last only for the session.

**Demo security warning:** the schema allows the public anon key full access. This is fine for a
local prototype. Before any real pilot, replace those policies with authenticated, role-based
policies. Student records must never be publicly readable or writable.

## Tests

`npm test` runs the rules and database-mapping tests.

## Accounts and roles

Sign-in uses Supabase Auth with email and password. There is no self sign-up.
Create users in Supabase, then add a row to `profiles` for each one. The exact SQL is in
`supabase/migrations/002_auth_rbac.sql`. Run `schema.sql` first, then the migration.
