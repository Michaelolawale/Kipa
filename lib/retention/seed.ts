// DEMO DATA. Invented metrics for the demo students in lib/schools/seed.ts.
import type { RetentionState } from "./logic";

export const seedRetention: RetentionState = {
  metrics: [
    { studentId: "T1", attendancePct: 96, gradeChange: 2, absences: 1, schoolChanges: 0 },
    { studentId: "T2", attendancePct: 82, gradeChange: -4, absences: 6, schoolChanges: 0 },
    { studentId: "T3", attendancePct: 70, gradeChange: -10, absences: 9, schoolChanges: 0 },
    { studentId: "T4", attendancePct: 88, gradeChange: 0, absences: 4, schoolChanges: 1 },
    { studentId: "T5", attendancePct: 75, gradeChange: -6, absences: 5, schoolChanges: 2 },
    { studentId: "T6", attendancePct: 91, gradeChange: -3, absences: 7, schoolChanges: 0 },
  ],
  interventions: [
    { id: "I1", studentId: "T3", action: "Teacher follow-up meeting with guardian", status: "in_progress", at: "2026-11-20T08:00:00Z" },
  ],
};
