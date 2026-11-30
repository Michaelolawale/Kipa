import { test } from "node:test";
import assert from "node:assert/strict";
import { approveTransfer, crossRegionMoves, decideRegion, deferTransfer, latestOutcome } from "./logic";
import { seedAppState } from "../store/state";

const AT = "2026-11-30T12:00:00Z";

test("a region decision is recorded and the latest decision wins", () => {
  const a = decideRegion(seedAppState, { iso: "NER", response: "expand_access", outcome: "deferred", at: AT });
  const b = decideRegion(a, { iso: "NER", response: "expand_access", outcome: "approved", at: AT });
  assert.equal(latestOutcome(b.decisions, "region", "NER"), "approved");
  assert.equal(b.decisions.length, 2);
});

test("only moves that cross a region boundary reach the ministry", () => {
  const moves = crossRegionMoves(seedAppState);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].match.bookId, "B4");
  assert.equal(moves[0].fromRegion, "Region B");
  assert.equal(moves[0].toRegion, "Region A");
});

test("approving a move transfers the book and records the decision", () => {
  const move = crossRegionMoves(seedAppState)[0];
  const next = approveTransfer(seedAppState, { match: move.match, at: AT });
  assert.equal(next.books.find((b) => b.id === "B4")?.holderSchoolId, "S2");
  assert.equal(latestOutcome(next.decisions, "transfer", move.key), "approved");
  assert.equal(crossRegionMoves(next).length, 0);
});

test("deferring a move keeps it in the queue, marked as deferred", () => {
  const move = crossRegionMoves(seedAppState)[0];
  const next = deferTransfer(seedAppState, { match: move.match, at: AT });
  assert.equal(next.books.find((b) => b.id === "B4")?.holderSchoolId, "S3");
  const after = crossRegionMoves(next);
  assert.equal(after.length, 1);
  assert.equal(after[0].latest, "deferred");
});
