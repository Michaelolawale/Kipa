// School directory rules. Pure functions, no UI or database.
// Students are identified only by a pseudonymous code, never a real name.

export interface School {
  id: string;
  name: string;
  region: string;
  isDemo: boolean;
}

export interface Student {
  id: string;
  schoolId: string;
  code: string;
  isDemo: boolean;
}

export interface SchoolsState {
  schools: School[];
  students: Student[];
}

const nextId = (prefix: string, items: { id: string }[]) => `${prefix}${items.length + 1}`;

export function addSchool(
  state: SchoolsState,
  input: { name: string; region: string; isDemo: boolean },
): SchoolsState {
  const name = input.name.trim();
  const region = input.region.trim();
  if (!name) throw new Error("Enter a school name");
  if (!region) throw new Error("Enter a region");
  if (state.schools.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
    throw new Error("A school with that name already exists");
  }
  const school: School = { id: nextId("S", state.schools), name, region, isDemo: input.isDemo };
  return { ...state, schools: [...state.schools, school] };
}

export function addStudent(
  state: SchoolsState,
  input: { schoolId: string; code: string; isDemo: boolean },
): SchoolsState {
  const code = input.code.trim().toUpperCase();
  if (!state.schools.some((s) => s.id === input.schoolId)) throw new Error("School not found");
  if (!code) throw new Error("Enter a pseudonymous student code");
  if (/\s/.test(code)) throw new Error("Codes cannot contain spaces. Use something like STU-014");
  if (state.students.some((s) => s.schoolId === input.schoolId && s.code === code)) {
    throw new Error("That student code is already used at this school");
  }
  const student: Student = { id: nextId("T", state.students), schoolId: input.schoolId, code, isDemo: input.isDemo };
  return { ...state, students: [...state.students, student] };
}

export function studentsAt(state: SchoolsState, schoolId: string): Student[] {
  return state.students.filter((s) => s.schoolId === schoolId);
}
