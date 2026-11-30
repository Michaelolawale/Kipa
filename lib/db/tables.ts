// Maps app collections to database tables, and converts between
// camelCase (app) and snake_case (database) field names.

export const COLLECTIONS = {
  schools: { table: "schools", key: "id", appendOnly: false },
  students: { table: "students", key: "id", appendOnly: false },
  books: { table: "textbooks", key: "id", appendOnly: false },
  requests: { table: "textbook_requests", key: "id", appendOnly: false },
  events: { table: "textbook_events", key: "id", appendOnly: true },
  metrics: { table: "student_metrics", key: "studentId", appendOnly: false },
  interventions: { table: "interventions", key: "id", appendOnly: false },
  decisions: { table: "ministry_decisions", key: "id", appendOnly: true },
} as const;

export type CollectionName = keyof typeof COLLECTIONS;

// Parents before children, so foreign keys are satisfied when inserting.
export const WRITE_ORDER: CollectionName[] = [
  "schools", "students", "books", "requests", "events", "metrics", "interventions", "decisions",
];

export const toSnake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export function toRow(obj: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [toSnake(k), v]));
}

export function fromRow(row: Record<string, unknown>): Record<string, unknown> {
  const { created_at: _createdAt, ...rest } = row;
  return Object.fromEntries(Object.entries(rest).map(([k, v]) => [toCamel(k), v]));
}
