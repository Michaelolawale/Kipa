import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, recordIntervention, setInterventionStatus, upsertStudentMetrics, type RetentionState } from "./logic";
import { seedRetention } from "./seed";

const base = { studentId: "X", attendancePct: 100, gradeChange: 0, absences: 0, schoolChanges: 0 };

test("a student with no risk factors scores zero and is low risk", () => {
  const a = assess(base);
  assert.equal(a.score, 0);
  assert.equal(a.level, "low");
  assert.equal(a.factors.length, 0);
});

test("each rule contributes its documented points", () => {
  const a = assess({ ...base, attendancePct: 80, gradeChange: -4, absences: 6, schoolChanges: 1 });
  const pts = Object.fromEntries(a.factors.map((f) => [f.label.split(" ")[0], f.points]));
  assert.equal(pts["Attendance"], 15);   // (90-80) * 1.5
  assert.equal(pts["Grades"], 10);       // 4 * 2.5
  assert.equal(pts["6"], 10);            // (6-4) * 5
  assert.equal(pts["Changed"], 10);      // 1 * 10
  assert.equal(a.score, 45);
  assert.equal(a.level, "medium");
});

test("each rule is capped at its maximum", () => {
  const a = assess({ ...base, attendancePct: 0, gradeChange: -100, absences: 100, schoolChanges: 10 });
  assert.equal(a.factors.find((f) => f.label.startsWith("Attendance"))?.points, 30);
  assert.equal(a.factors.find((f) => f.label.startsWith("Grades"))?.points, 25);
  assert.equal(a.factors.find((f) => f.label.includes("absences"))?.points, 25);
  assert.equal(a.factors.find((f) => f.label.startsWith("Changed"))?.points, 20);
  assert.equal(a.score, 100);
});

test("the score equals the sum of the listed factors", () => {
  for (const m of seedRetention.metrics) {
    const a = assess(m);
    assert.equal(a.score, Math.min(100, a.factors.reduce((s, f) => s + f.points, 0)));
  }
});

test("level thresholds: exactly 40 is medium and exactly 70 is high", () => {
  // Attendance 70% = 30 points, 6 absences = 10 points -> total 40.
  const medium = assess({ ...base, attendancePct: 70, absences: 6 });
  assert.equal(medium.score, 40);
  assert.equal(medium.level, "medium");
  // Attendance 70% = 30, grades down 10 = 25, 7 absences = 15 -> total 70.
  const high = assess({ ...base, attendancePct: 70, gradeChange: -10, absences: 7 });
  assert.equal(high.score, 70);
  assert.equal(high.level, "high");
  // Just under 40 stays low.
  assert.equal(assess({ ...base, attendancePct: 70, absences: 5 }).level, "low");
});

test("seed students produce the expected levels", () => {
  const levels = Object.fromEntries(seedRetention.metrics.map((m) => [m.studentId, assess(m).level]));
  assert.equal(levels["T3"], "high");
  assert.equal(levels["T1"], "low");
  assert.equal(levels["T5"], "medium");
});

test("an intervention needs an action and a known student", () => {
  assert.throws(() => recordIntervention(seedRetention, { studentId: "T1", action: " ", at: "t" }), /Describe/);
  assert.throws(() => recordIntervention(seedRetention, { studentId: "T99", action: "Call", at: "t" }), /not found/);
});

test("interventions start open and their status can be changed", () => {
  const s: RetentionState = recordIntervention(seedRetention, { studentId: "T1", action: "Check-in", at: "t" });
  const added = s.interventions[s.interventions.length - 1];
  assert.equal(added.status, "open");
  const closed = setInterventionStatus(s, { id: added.id, status: "closed" });
  assert.equal(closed.interventions.find((i) => i.id === added.id)?.status, "closed");
});

test("upsertStudentMetrics inserts new metrics, updates existing ones, and validates ranges", () => {
  const inserted = upsertStudentMetrics(seedRetention, {
    studentId: "T99",
    attendancePct: 84,
    gradeChange: -2,
    absences: 5,
    schoolChanges: 0,
  });
  assert.equal(inserted.metrics.length, seedRetention.metrics.length + 1);
  const updated = upsertStudentMetrics(inserted, {
    studentId: "T99",
    attendancePct: 95,
    gradeChange: 1,
    absences: 1,
    schoolChanges: 0,
  });
  assert.equal(updated.metrics.length, inserted.metrics.length);
  assert.equal(updated.metrics.find((m) => m.studentId === "T99")?.attendancePct, 95);
  assert.throws(
    () => upsertStudentMetrics(seedRetention, { ...base, attendancePct: 120 }),
    /between 0% and 100%/,
  );
});
