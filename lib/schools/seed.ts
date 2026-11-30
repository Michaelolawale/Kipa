// DEMO DATA. Invented schools and pseudonymous codes. No real students.
import type { SchoolsState } from "./logic";

export const seedSchools: SchoolsState = {
  schools: [
    { id: "S1", name: "Alpha Primary (demo)", region: "Region A", isDemo: true },
    { id: "S2", name: "Beta Secondary (demo)", region: "Region A", isDemo: true },
    { id: "S3", name: "Gamma Community School (demo)", region: "Region B", isDemo: true },
  ],
  students: [
    { id: "T1", schoolId: "S1", code: "STU-001", isDemo: true },
    { id: "T2", schoolId: "S1", code: "STU-002", isDemo: true },
    { id: "T3", schoolId: "S1", code: "STU-003", isDemo: true },
    { id: "T4", schoolId: "S2", code: "STU-101", isDemo: true },
    { id: "T5", schoolId: "S2", code: "STU-102", isDemo: true },
    { id: "T6", schoolId: "S3", code: "STU-201", isDemo: true },
  ],
};
