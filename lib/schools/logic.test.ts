import { test } from "node:test";
import assert from "node:assert/strict";
import { addSchool, addStudent, studentsAt } from "./logic";
import { seedSchools } from "./seed";

test("adding a school assigns an id and keeps the demo flag", () => {
  const s = addSchool(seedSchools, { name: "Delta School", region: "Region C", isDemo: false });
  assert.equal(s.schools.length, 4);
  assert.equal(s.schools[3].id, "S4");
  assert.equal(s.schools[3].isDemo, false);
});

test("school names must be unique, ignoring case", () => {
  assert.throws(
    () => addSchool(seedSchools, { name: "alpha primary (DEMO)", region: "A", isDemo: true }),
    /already exists/,
  );
});

test("school name and region are required", () => {
  assert.throws(() => addSchool(seedSchools, { name: " ", region: "A", isDemo: true }), /school name/);
  assert.throws(() => addSchool(seedSchools, { name: "New", region: "", isDemo: true }), /region/);
});

test("student codes are normalised and unique within a school", () => {
  const s = addStudent(seedSchools, { schoolId: "S1", code: " stu-010 ", isDemo: true });
  assert.equal(studentsAt(s, "S1").at(-1)?.code, "STU-010");
  assert.throws(() => addStudent(seedSchools, { schoolId: "S1", code: "stu-001", isDemo: true }), /already used/);
});

test("the same student code may be used at a different school", () => {
  const s = addStudent(seedSchools, { schoolId: "S3", code: "STU-001", isDemo: true });
  assert.equal(studentsAt(s, "S3").length, 2);
});

test("student codes reject spaces and unknown schools", () => {
  assert.throws(() => addStudent(seedSchools, { schoolId: "S1", code: "STU 9", isDemo: true }), /spaces/);
  assert.throws(() => addStudent(seedSchools, { schoolId: "S9", code: "STU-9", isDemo: true }), /not found/);
});
