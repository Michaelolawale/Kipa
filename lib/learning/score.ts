import type { Question } from "./content";

export function scoreQuiz(questions: Question[], picks: (number | null)[]): { correct: number; total: number } {
  let correct = 0;
  questions.forEach((q, i) => {
    if (picks[i] === q.answer) correct += 1;
  });
  return { correct, total: questions.length };
}
