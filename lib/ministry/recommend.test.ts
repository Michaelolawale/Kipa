import { test } from "node:test";
import assert from "node:assert/strict";
import { recommend, type RankedRegion } from "./recommend";

const rows: RankedRegion[] = [
  { rank: 1, country: "Niger", iso: "NER", PRI: 97.6, driver: "out-of-school burden", oos_total_year: 2017, lays_year: 2020 },
  { rank: 2, country: "Chad", iso: "TCD", PRI: 96.1, driver: "learning deficit", oos_total_year: 2019, lays_year: 2020 },
  { rank: 3, country: "Mali", iso: "MLI", PRI: 90, driver: "out-of-school burden", oos_total_year: null, lays_year: 2020 },
];

test("only the top N regions are recommended", () => {
  assert.equal(recommend(rows, 2).length, 2);
});

test("the response follows the main driver", () => {
  const [a, b] = recommend(rows, 2);
  assert.equal(a.response, "expand_access");
  assert.equal(b.response, "teacher_support");
});

test("each proposal states the problem with its data years", () => {
  const [a] = recommend(rows, 1);
  assert.match(a.reason, /Ranked 1 of 3/);
  assert.match(a.reason, /out-of-school burden/);
  assert.match(a.reason, /from 2017/);
});

test("a missing data year is shown as unknown, not hidden", () => {
  const mali = recommend(rows, 3)[2];
  assert.match(mali.reason, /from an unknown year/);
});

test("a transition-driven region gets the transition response", () => {
  const rec = recommend([
    { rank: 1, country: "Mozambique", iso: "MOZ", PRI: 83.7, driver: "transition loss", oos_total_year: 2015, transition_loss: 72.2, transition_loss_year: 2015, lays_year: 2020 },
  ], 1)[0];
  assert.equal(rec.response, "transition_support");
  assert.match(rec.reason, /transition data from 2015/);
});
