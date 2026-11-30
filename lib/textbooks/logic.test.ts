import { test } from "node:test";
import assert from "node:assert/strict";
import {
  gradeBook, impact, openRequest, registerBook, suggestMatches, transferBook, type ExchangeState,
} from "./logic";
import { seedState } from "./seed";

const AT = "2026-11-30T10:00:00Z";
const empty = (): ExchangeState => ({ schools: seedState.schools, books: [], events: [], requests: [] });

test("registering a book assigns a sequential QR code and logs an event", () => {
  const s = registerBook(empty(), { title: "Art Grade 4", holderSchoolId: "S1", grade: "A", at: AT });
  assert.equal(s.books[0].qrCode, "KIPA-TB-0001");
  assert.equal(s.books[0].holderSchoolId, "S1");
  assert.equal(s.events.length, 1);
  assert.equal(s.events[0].type, "register");
});

test("grade D retires a book and grade C sends it to repair", () => {
  const base = registerBook(empty(), { title: "X", holderSchoolId: "S1", grade: "A", at: AT });
  const toC = gradeBook(base, { bookId: "B1", grade: "C", at: AT });
  assert.equal(toC.books[0].status, "in_repair");
  const toD = gradeBook(base, { bookId: "B1", grade: "D", at: AT });
  assert.equal(toD.books[0].status, "retired");
});

test("grade C and retired books cannot be transferred", () => {
  const s = gradeBook(seedState, { bookId: "B1", grade: "C", at: AT });
  assert.throws(() => transferBook(s, { bookId: "B1", toSchoolId: "S2", requestId: null, at: AT }), /grade A or B/);
  assert.throws(() => transferBook(seedState, { bookId: "B7", toSchoolId: "S1", requestId: null, at: AT }), /Retired/);
});

test("a book cannot be sent to the school that already holds it", () => {
  assert.throws(() => transferBook(seedState, { bookId: "B1", toSchoolId: "S1", requestId: null, at: AT }), /already/);
});

test("a transfer keeps history: holder changes and the old holder is recorded", () => {
  const s = transferBook(seedState, { bookId: "B1", toSchoolId: "S2", requestId: null, at: AT });
  const last = s.events[s.events.length - 1];
  assert.equal(s.books.find((b) => b.id === "B1")?.holderSchoolId, "S2");
  assert.equal(last.fromSchoolId, "S1");
  assert.equal(last.toSchoolId, "S2");
});

test("suggestions exclude same-school books and non-A/B books", () => {
  const suggestions = suggestMatches(seedState);
  const ids = suggestions.map((m) => m.bookId);
  assert.ok(!ids.includes("B3"), "grade C book must not be suggested");
  assert.ok(!ids.includes("B7"), "retired book must not be suggested");
  for (const m of suggestions) assert.notEqual(m.fromSchoolId, m.toSchoolId);
});

test("a book is suggested at most once across requests", () => {
  const ids = suggestMatches(seedState).map((m) => m.bookId);
  assert.equal(new Set(ids).size, ids.length);
});

test("a request-linked transfer fulfils the request and counts as an avoided purchase", () => {
  const s = transferBook(seedState, { bookId: "B4", toSchoolId: "S2", requestId: "R1", at: AT });
  assert.equal(s.requests.find((r) => r.id === "R1")?.fulfilled, 1);
  assert.equal(impact(s).purchasesAvoided, 1);
});

test("a book that does not match the request is rejected", () => {
  assert.throws(
    () => transferBook(seedState, { bookId: "B5", toSchoolId: "S2", requestId: "R1", at: AT }),
    /does not match/,
  );
});

test("a manual transfer without a request is reuse but not an avoided purchase", () => {
  const s = transferBook(seedState, { bookId: "B1", toSchoolId: "S3", requestId: null, at: AT });
  const i = impact(s);
  assert.equal(i.reuseTransfers, 1);
  assert.equal(i.purchasesAvoided, 0);
});

test("impact reports circulation rate as transfers over books registered", () => {
  const s = transferBook(seedState, { bookId: "B1", toSchoolId: "S3", requestId: null, at: AT });
  assert.equal(impact(s).circulationRate, 1 / seedState.books.length);
});

test("openRequest rejects zero quantity and blank titles", () => {
  assert.throws(() => openRequest(seedState, { schoolId: "S1", title: "Maths", quantity: 0 }), /at least 1/);
  assert.throws(() => openRequest(seedState, { schoolId: "S1", title: "  ", quantity: 1 }), /title/);
});

import { costAvoided } from "./logic";

test("cost avoided is null until a valid unit price is given", () => {
  assert.equal(costAvoided(5, null), null);
  assert.equal(costAvoided(5, -1), null);
  assert.equal(costAvoided(5, 12.5), 62.5);
});
