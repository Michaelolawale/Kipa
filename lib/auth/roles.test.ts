import { test } from "node:test";
import assert from "node:assert/strict";
import { canManageSchools, canRegisterStudents, canView, pageForPath } from "./roles";

test("ministry can open every page", () => {
  for (const page of ["overview", "priority", "schools", "retention", "textbooks", "impact", "learning"] as const) {
    assert.equal(canView("ministry", page), true, page);
  }
});

test("teachers cannot open schools, textbooks, impact or priority", () => {
  assert.equal(canView("teacher", "schools"), false);
  assert.equal(canView("teacher", "textbooks"), false);
  assert.equal(canView("teacher", "impact"), false);
  assert.equal(canView("teacher", "priority"), false);
  assert.equal(canView("teacher", "retention"), true);
});

test("only ministry registers schools", () => {
  assert.equal(canManageSchools("ministry"), true);
  assert.equal(canManageSchools("school_admin"), false);
  assert.equal(canManageSchools("teacher"), false);
});

test("teachers cannot register students", () => {
  assert.equal(canRegisterStudents("teacher"), false);
  assert.equal(canRegisterStudents("school_admin"), true);
});

test("paths map to pages, and unknown paths fall back to overview", () => {
  assert.equal(pageForPath("/textbooks"), "textbooks");
  assert.equal(pageForPath("/dashboard"), "overview");
  assert.equal(pageForPath("/nowhere"), "overview");
});
