"use client";

import { useState } from "react";
import { LESSONS, type Lesson } from "@/lib/learning/content";
import { scoreQuiz } from "@/lib/learning/score";

export default function LearningHub() {
  const [activeId, setActiveId] = useState<string>(LESSONS[0].id);
  const [picks, setPicks] = useState<Record<string, (number | null)[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const lesson: Lesson = LESSONS.find((l) => l.id === activeId) ?? LESSONS[0];
  const current = picks[lesson.id] ?? lesson.questions.map(() => null);
  const isChecked = checked[lesson.id] ?? false;
  const result = scoreQuiz(lesson.questions, current);
  const completedCount = LESSONS.filter((l) => checked[l.id]).length;

  function choose(qIndex: number, option: number) {
    if (isChecked) return;
    const next = [...current];
    next[qIndex] = option;
    setPicks({ ...picks, [lesson.id]: next });
  }

  function reset() {
    setPicks({ ...picks, [lesson.id]: lesson.questions.map(() => null) });
    setChecked({ ...checked, [lesson.id]: false });
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">Sustainability Learning Hub · SDG 12</div>
          <h2>Classroom lessons on reuse and responsible consumption</h2>
          <p className="muted">
            Teachers present a lesson on screen and run the short quiz together with the class. No individual student
            accounts are required.
          </p>
        </div>
        <div className="meta-line">
          <strong className="tabular">{completedCount} of {LESSONS.length}</strong>
          <span>lessons completed this session</span>
        </div>
      </div>

      <div className="notice info">
        Demonstration curriculum content. Teacher-reviewed, locally adapted lessons replace these placeholders before a
        school pilot.
      </div>

      <div className="learn-layout">
        <div className="lesson-list" role="tablist" aria-label="Sustainability lessons">
          {LESSONS.map((l, idx) => {
            const done = checked[l.id] ?? false;
            const lessonScore = done
              ? scoreQuiz(l.questions, picks[l.id] ?? l.questions.map(() => null))
              : null;
            return (
              <button
                key={l.id}
                type="button"
                className={`lesson-item ${l.id === lesson.id ? "active" : ""}`}
                onClick={() => setActiveId(l.id)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
                  <span className="small muted">Module 0{idx + 1}</span>
                  {done && lessonScore && (
                    <span className="status-tag ok">
                      {lessonScore.correct}/{lessonScore.total}
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 14.5 }}>{l.title}</span>
                <span className="muted">
                  {l.minutes} min · {l.questions.length} quiz questions
                </span>
              </button>
            );
          })}
        </div>

        <div className="card">
          <div className="meta-line" style={{ marginBottom: 6 }}>
            <span>{lesson.minutes} minutes</span>
            <span aria-hidden="true">·</span>
            <span>{lesson.questions.length} class quiz items</span>
          </div>
          <h3 style={{ fontSize: 22, marginBottom: 10 }}>{lesson.title}</h3>
          <p style={{ fontSize: 15, color: "var(--ink-2)" }}>{lesson.summary}</p>

          <h4>Key classroom points</h4>
          <ul className="history">
            {lesson.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>

          <h4>Class quiz</h4>
          {lesson.questions.map((q, qi) => (
            <div key={q.prompt} className="question">
              <p className="q-prompt">
                {qi + 1}. {q.prompt}
              </p>
              {q.options.map((opt, oi) => {
                const selected = current[qi] === oi;
                const correct = isChecked && oi === q.answer;
                const wrong = isChecked && selected && oi !== q.answer;
                return (
                  <label
                    key={opt}
                    className={`option ${selected ? "selected" : ""} ${correct ? "correct" : ""} ${wrong ? "wrong" : ""}`}
                  >
                    <input
                      type="radio"
                      name={`${lesson.id}-${qi}`}
                      checked={selected}
                      disabled={isChecked}
                      onChange={() => choose(qi, oi)}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
              {isChecked && (
                <p className="small muted" style={{ marginTop: 8, marginBottom: 0 }}>
                  <strong>Explanation:</strong> {q.explanation}
                </p>
              )}
            </div>
          ))}

          <div className="form-row" style={{ marginTop: 12, marginBottom: 0 }}>
            {!isChecked ? (
              <button type="button" onClick={() => setChecked({ ...checked, [lesson.id]: true })}>
                Check class answers
              </button>
            ) : (
              <>
                <span className="status-tag ok">
                  Score: {result.correct} of {result.total} correct
                </span>
                <button type="button" className="secondary sm" onClick={reset}>
                  Reset quiz
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
