import { test } from "node:test";
import assert from "node:assert/strict";
import { fromRow, toCamel, toRow, toSnake, WRITE_ORDER } from "./tables";

test("field names convert both ways", () => {
  assert.equal(toSnake("attendancePct"), "attendance_pct");
  assert.equal(toSnake("studentId"), "student_id");
  assert.equal(toCamel("school_changes"), "schoolChanges");
  assert.equal(toCamel("qr_code"), "qrCode");
});

test("a row round-trips and drops created_at", () => {
  const app = { fromSchoolId: "S1", toSchoolId: null, requestId: null, grade: "A" };
  const db = toRow(app);
  assert.deepEqual(db, { from_school_id: "S1", to_school_id: null, request_id: null, grade: "A" });
  assert.deepEqual(fromRow({ ...db, created_at: "2026-11-30" }), app);
});

test("write order puts parents before children", () => {
  assert.ok(WRITE_ORDER.indexOf("schools") < WRITE_ORDER.indexOf("students"));
  assert.ok(WRITE_ORDER.indexOf("books") < WRITE_ORDER.indexOf("events"));
  assert.ok(WRITE_ORDER.indexOf("requests") < WRITE_ORDER.indexOf("events"));
});
