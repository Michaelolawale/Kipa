import { test } from "node:test";
import assert from "node:assert/strict";
import { planWrites } from "./plan";
import { emptyAppState, seedAppState, type AppState } from "../store/state";

const count = (plans: ReturnType<typeof planWrites>, name: string, kind: "inserts" | "updates") =>
  plans.find((p) => p.name === name)?.[kind].length ?? 0;

test("seeding an empty database inserts every seed row and nothing else", () => {
  const plans = planWrites(emptyAppState, seedAppState);
  assert.equal(count(plans, "books", "inserts"), seedAppState.books.length);
  assert.equal(count(plans, "events", "inserts"), seedAppState.events.length);
  assert.equal(plans.reduce((n, p) => n + p.updates.length, 0), 0);
});

test("an unchanged state writes nothing", () => {
  const plans = planWrites(seedAppState, seedAppState);
  assert.equal(plans.reduce((n, p) => n + p.inserts.length + p.updates.length, 0), 0);
});

test("changing a book's holder is an update to books only", () => {
  const next: AppState = {
    ...seedAppState,
    books: seedAppState.books.map((b) => (b.id === "B1" ? { ...b, holderSchoolId: "S2" } : b)),
  };
  const plans = planWrites(seedAppState, next);
  assert.equal(count(plans, "books", "updates"), 1);
  assert.equal(count(plans, "books", "inserts"), 0);
});

test("a new transfer event is an insert", () => {
  const next: AppState = {
    ...seedAppState,
    events: [...seedAppState.events, {
      id: "E8", type: "transfer", bookId: "B1", fromSchoolId: "S1", toSchoolId: "S2",
      grade: null, requestId: null, at: "2026-11-30T10:00:00Z",
    }],
  };
  const plans = planWrites(seedAppState, next);
  assert.equal(count(plans, "events", "inserts"), 1);
  assert.equal(count(plans, "events", "updates"), 0);
});

test("editing an existing event is refused, because history is append-only", () => {
  const next: AppState = {
    ...seedAppState,
    events: seedAppState.events.map((e, i) => (i === 0 ? { ...e, grade: "D" as const } : e)),
  };
  assert.throws(() => planWrites(seedAppState, next), /append-only/);
});

test("removing a school is refused", () => {
  const next: AppState = { ...seedAppState, schools: seedAppState.schools.slice(1) };
  assert.throws(() => planWrites(seedAppState, next), /removing rows/);
});

test("retention metrics are keyed by studentId", () => {
  const next: AppState = {
    ...seedAppState,
    metrics: seedAppState.metrics.map((m) => (m.studentId === "T1" ? { ...m, absences: 3 } : m)),
  };
  const plans = planWrites(seedAppState, next);
  const update = plans.find((p) => p.name === "metrics")?.updates[0];
  assert.equal(update?.studentId, "T1");
  assert.equal(plans.find((p) => p.name === "metrics")?.key, "studentId");
});
