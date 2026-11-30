"use client";

import { FormEvent, useMemo, useState } from "react";
import { assess, recordIntervention, setInterventionStatus, type InterventionStatus, type RetentionState } from "@/lib/retention/logic";
import { useApp } from "@/components/store/AppStore";

type Notice = { kind: "ok" | "err"; text: string } | null;
const STATUSES: InterventionStatus[] = ["open", "in_progress", "closed"];

export default function RetentionView() {
  const { state, commit } = useApp();
  const [notice, setNotice] = useState<Notice>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [action, setAction] = useState("");

  const rows = useMemo(
    () =>
      state.metrics
        .map((m) => {
          const student = state.students.find((s) => s.id === m.studentId);
          const school = state.schools.find((s) => s.id === student?.schoolId);
          return { assessment: assess(m), code: student?.code ?? m.studentId, school: school?.name ?? "—" };
        })
        .sort((a, b) => b.assessment.score - a.assessment.score),
    [state],
  );

  const selected = rows.find((r) => r.assessment.studentId === selectedId) ?? null;
  const selectedInterventions = selected
    ? state.interventions.filter((i) => i.studentId === selected.assessment.studentId)
    : [];

  function attempt(action: () => void, okText: string) {
    try {
      action();
      setNotice({ kind: "ok", text: okText });
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong" });
    }
  }

  function onRecord(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      if (!selected) throw new Error("Select a student first");
      commit(recordIntervention(state, { studentId: selected.assessment.studentId, action, at: new Date().toISOString() }));
      setAction("");
    }, "Intervention recorded.");
  }

  return (
    <section>
      <h2>Retention</h2>
      <div className="card">
        <p style={{ marginTop: 0 }}>
          This is a <strong>rules-based demonstration score</strong>, not a trained prediction. Every point
          comes from a visible rule, and no score leads to an automatic decision. Teachers review each case.
        </p>
        <p className="muted" style={{ marginBottom: 0 }}>
          Rules: attendance below 90% (up to 30 points), grades down on the previous term (up to 25), absences
          above 4 (up to 25), and school changes (up to 20). Score 40 or more is medium risk and 70 or more is high.
          Students and metrics are invented.
        </p>
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="grid-2">
        <div className="card" style={{ overflowX: "auto" }}>
          <h3 style={{ marginTop: 0 }}>Students by risk</h3>
          <table className="ranking">
            <thead>
              <tr>
                <th>Student</th>
                <th>School</th>
                <th>Score</th>
                <th>Level</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.assessment.studentId}
                  className={`row-click ${r.assessment.studentId === selectedId ? "row-selected" : ""}`}
                  onClick={() => setSelectedId(r.assessment.studentId)}
                >
                  <td>{r.code}</td>
                  <td>{r.school}</td>
                  <td>{r.assessment.score}/100</td>
                  <td>
                    <span className={`badge ${r.assessment.level === "low" ? "ok" : r.assessment.level === "medium" ? "warn" : ""}`}>
                      {r.assessment.level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          {selected ? (
            <>
              <h3 style={{ marginTop: 0 }}>{selected.code} · score {selected.assessment.score}/100</h3>
              <h4>Why this score</h4>
              {selected.assessment.factors.length === 0 && <p className="muted">No risk factors recorded.</p>}
              <ul className="history">
                {selected.assessment.factors.map((f) => (
                  <li key={f.label}>
                    {f.label}: <strong>+{f.points}</strong>
                  </li>
                ))}
              </ul>

              <h4>Interventions</h4>
              {selectedInterventions.length === 0 && <p className="muted">None recorded yet.</p>}
              <ul className="history">
                {selectedInterventions.map((i) => (
                  <li key={i.id}>
                    {i.action}{" "}
                    <select
                      value={i.status}
                      onChange={(e) =>
                        attempt(
                          () => commit(setInterventionStatus(state, { id: i.id, status: e.target.value as InterventionStatus })),
                          "Status updated.",
                        )
                      }
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                    </select>
                  </li>
                ))}
              </ul>

              <form onSubmit={onRecord} className="form-row">
                <input
                  placeholder="e.g. Guardian meeting, reading support"
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit">Record intervention</button>
              </form>
            </>
          ) : (
            <p className="muted">Select a student to see why they were scored and record interventions.</p>
          )}
        </div>
      </div>
    </section>
  );
}
