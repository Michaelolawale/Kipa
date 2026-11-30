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
      <div className="page-title">
        <div className="eyebrow">Sustainability Hub</div>
        <h2>Learning about reuse, in class</h2>
        <p className="muted">
          Teachers show a lesson on screen and run the quiz with the class. No student accounts are needed.
        </p>
      </div>

      <div className="notice ok">
        Demonstration content. Teacher-reviewed, curriculum-aligned lessons replace these before any pilot.
      </div>

      <div className="learn-layout">
        <div className="lesson-list">
          {LESSONS.map((l) => (
            <button
              key={l.id}
              className={`lesson-item ${l.id === lesson.id ? "active" : ""}`}
              onClick={() => setActiveId(l.id)}
            >
              <span className="lesson-title">{l.title}</span>
              <span className="muted small">{l.minutes} min · {l.questions.length} questions</span>
            </button>
          ))}
        </div>

        <div className="card lesson-body">
          <h3>{lesson.title}</h3>
          <p>{lesson.summary}</p>
          <ul className="points">
            {lesson.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>

          <h4>Class quiz</h4>
          {lesson.questions.map((q, qi) => (
            <div key={q.prompt} className="question">
              <p className="q-prompt">{qi + 1}. {q.prompt}</p>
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
                    {opt}
                  </label>
                );
              })}
              {isChecked && <p className="muted explain">{q.explanation}</p>}
            </div>
          ))}

          <div className="form-row">
            {!isChecked ? (
              <button onClick={() => setChecked({ ...checked, [lesson.id]: true })}>Check answers</button>
            ) : (
              <>
                <span className="badge ok">{result.correct} of {result.total} correct</span>
                <button className="secondary" onClick={reset}>Try again</button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
