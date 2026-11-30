import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreQuiz } from "./score";
import { LESSONS } from "./content";

test("every lesson has questions with a valid answer index", () => {
  for (const lesson of LESSONS) {
    assert.ok(lesson.questions.length > 0, lesson.id);
    for (const q of lesson.questions) {
      assert.ok(q.answer >= 0 && q.answer < q.options.length, `${lesson.id}: ${q.prompt}`);
    }
  }
});

test("scoring counts correct answers and ignores unanswered questions", () => {
  const qs = LESSONS[0].questions;
  assert.deepEqual(scoreQuiz(qs, [qs[0].answer, null]), { correct: 1, total: 2 });
  assert.deepEqual(scoreQuiz(qs, [qs[0].answer, qs[1].answer]), { correct: 2, total: 2 });
  assert.deepEqual(scoreQuiz(qs, [null, null]), { correct: 0, total: 2 });
});
