// The whole application state in one place. Every module reads from and writes to this.
import type { School, Student } from "../schools/logic";
import { seedSchools } from "../schools/seed";
import type { CirculationEvent, Request, Textbook } from "../textbooks/logic";
import { seedState } from "../textbooks/seed";
import type { Intervention, StudentMetrics } from "../retention/logic";
import { seedRetention } from "../retention/seed";

export interface AppState {
  schools: School[];
  students: Student[];
  books: Textbook[];
  events: CirculationEvent[];
  requests: Request[];
  metrics: StudentMetrics[];
  interventions: Intervention[];
}

export const emptyAppState: AppState = {
  schools: [], students: [], books: [], events: [], requests: [], metrics: [], interventions: [],
};

// DEMO DATA. Used to fill an empty database, or when no database is configured.
export const seedAppState: AppState = {
  schools: seedSchools.schools,
  students: seedSchools.students,
  books: seedState.books,
  events: seedState.events,
  requests: seedState.requests,
  metrics: seedRetention.metrics,
  interventions: seedRetention.interventions,
};

export const isEmpty = (s: AppState) => Object.values(s).every((rows) => rows.length === 0);
