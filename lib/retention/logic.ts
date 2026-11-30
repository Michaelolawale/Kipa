// Rules-based early-warning score. This is NOT a trained model.
// Each point comes from a visible rule below, so every score can be explained.
// A score is a prompt for teacher review, never an automatic decision.

export interface StudentMetrics {
  studentId: string;
  attendancePct: number;   // percentage of sessions attended this term
  gradeChange: number;     // change in average score vs previous term (negative = decline)
  absences: number;        // absences in the last term
  schoolChanges: number;   // number of times the student changed school
}

export type RiskLevel = "low" | "medium" | "high";
export interface Factor { label: string; points: number; }
export interface Assessment { studentId: string; score: number; level: RiskLevel; factors: Factor[]; }

export type InterventionStatus = "open" | "in_progress" | "closed";
export interface Intervention {
  id: string;
  studentId: string;
  action: string;
  status: InterventionStatus;
  at: string;
}

export interface RetentionState {
  metrics: StudentMetrics[];
  interventions: Intervention[];
}

export const THRESHOLDS = { medium: 40, high: 70 };

// Rules (maximum points in brackets):
//   attendance below 90%            up to 30   (1.5 points per point below 90)
//   grades down vs previous term    up to 25   (2.5 points per point of decline)
//   absences above 4 last term      up to 25   (5 points per absence above 4)
//   changed school                  up to 20   (10 points per change)
const round = (n: number) => Math.round(n);

export function assess(m: StudentMetrics): Assessment {
  const candidates: Factor[] = [
    {
      label: `Attendance ${m.attendancePct}% (below 90%)`,
      points: round(Math.min(30, Math.max(0, (90 - m.attendancePct) * 1.5))),
    },
    {
      label: `Grades down ${Math.abs(m.gradeChange)} points on previous term`,
      points: round(Math.min(25, Math.max(0, -m.gradeChange * 2.5))),
    },
    {
      label: `${m.absences} absences last term (repeated absence)`,
      points: round(Math.min(25, Math.max(0, (m.absences - 4) * 5))),
    },
    {
      label: `Changed school ${m.schoolChanges} time${m.schoolChanges === 1 ? "" : "s"}`,
      points: round(Math.min(20, Math.max(0, m.schoolChanges * 10))),
    },
  ];
  const factors = candidates.filter((f) => f.points > 0);
  // Sum the rounded factor points so the displayed score always equals the listed parts.
  const score = Math.min(100, factors.reduce((sum, f) => sum + f.points, 0));
  const level: RiskLevel = score >= THRESHOLDS.high ? "high" : score >= THRESHOLDS.medium ? "medium" : "low";
  return { studentId: m.studentId, score, level, factors };
}

export function recordIntervention(
  state: RetentionState,
  input: { studentId: string; action: string; at: string },
): RetentionState {
  const action = input.action.trim();
  if (!action) throw new Error("Describe the action taken");
  if (!state.metrics.some((m) => m.studentId === input.studentId)) throw new Error("Student not found");
  const item: Intervention = {
    id: `I${state.interventions.length + 1}`,
    studentId: input.studentId,
    action,
    status: "open",
    at: input.at,
  };
  return { ...state, interventions: [...state.interventions, item] };
}

export function setInterventionStatus(
  state: RetentionState,
  input: { id: string; status: InterventionStatus },
): RetentionState {
  if (!state.interventions.some((i) => i.id === input.id)) throw new Error("Intervention not found");
  return {
    ...state,
    interventions: state.interventions.map((i) => (i.id === input.id ? { ...i, status: input.status } : i)),
  };
}

export function upsertStudentMetrics(state: RetentionState, input: StudentMetrics): RetentionState {
  if (!Number.isFinite(input.attendancePct) || input.attendancePct < 0 || input.attendancePct > 100) {
    throw new Error("Attendance must be between 0% and 100%");
  }
  if (!Number.isFinite(input.gradeChange)) {
    throw new Error("Enter a valid grade change");
  }
  if (!Number.isFinite(input.absences) || input.absences < 0) {
    throw new Error("Absences cannot be negative");
  }
  if (!Number.isFinite(input.schoolChanges) || input.schoolChanges < 0) {
    throw new Error("School changes cannot be negative");
  }
  const normalized: StudentMetrics = {
    studentId: input.studentId,
    attendancePct: Math.round(input.attendancePct),
    gradeChange: Math.round(input.gradeChange),
    absences: Math.round(input.absences),
    schoolChanges: Math.round(input.schoolChanges),
  };
  const exists = state.metrics.some((m) => m.studentId === normalized.studentId);
  return {
    ...state,
    metrics: exists
      ? state.metrics.map((m) => (m.studentId === normalized.studentId ? normalized : m))
      : [...state.metrics, normalized],
  };
}
