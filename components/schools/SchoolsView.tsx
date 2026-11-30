"use client";

import { FormEvent, useState } from "react";
import { useApp } from "@/components/store/AppStore";
import { useAuth } from "@/components/auth/AuthGate";
import { addSchool, addStudent, studentsAt } from "@/lib/schools/logic";
import { canManageSchools, canRegisterStudents } from "@/lib/auth/roles";

type Notice = { kind: "ok" | "err"; text: string } | null;

export default function SchoolsView() {
  const { state, commit } = useApp();
  const { profile } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(state.schools[0]?.id ?? null);
  const [notice, setNotice] = useState<Notice>(null);

  const [name, setName] = useState("");
  const [region, setRegion] = useState("");
  const [code, setCode] = useState("");

  const selected = state.schools.find((s) => s.id === selectedId) ?? null;
  const roster = selected ? studentsAt(state, selected.id) : [];

  function attempt(action: () => void, okText: string) {
    try {
      action();
      setNotice({ kind: "ok", text: okText });
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong" });
    }
  }

  function onAddSchool(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      const next = addSchool(state, { name, region, isDemo: true });
      commit(next);
      setSelectedId(next.schools[next.schools.length - 1].id);
      setName("");
      setRegion("");
    }, "School added.");
  }

  function onAddStudent(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      if (!selected) throw new Error("Select a school first");
      commit(addStudent(state, { schoolId: selected.id, code, isDemo: true }));
      setCode("");
    }, "Student code added.");
  }

  return (
    <section>
      <h2>Schools</h2>
      <p className="muted">
        Students are identified by pseudonymous codes, never real names. Demonstration records only.
      </p>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="grid-2">
        <div className="card" style={{ overflowX: "auto" }}>
          <h3>Directory</h3>
          <table className="ranking">
            <thead>
              <tr>
                <th>School</th>
                <th>Region</th>
                <th>Students</th>
              </tr>
            </thead>
            <tbody>
              {state.schools.map((s) => (
                <tr
                  key={s.id}
                  className={`row-click ${s.id === selectedId ? "row-selected" : ""}`}
                  onClick={() => setSelectedId(s.id)}
                >
                  <td>{s.name}</td>
                  <td>{s.region}</td>
                  <td>{studentsAt(state, s.id).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>{selected ? selected.name : "No school selected"}</h3>
          {selected && (
            <>
              <p className="muted">Region: {selected.region}</p>
              <h4>Student roster</h4>
              {roster.length === 0 && <p className="muted">No students yet.</p>}
              <ul className="history">
                {roster.map((st) => (
                  <li key={st.id}>{st.code}</li>
                ))}
              </ul>
              {canRegisterStudents(profile.role) && (
                <form onSubmit={onAddStudent} className="form-row">
                  <input
                    placeholder="Pseudonymous code, e.g. STU-014"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                  <button type="submit">Add student</button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {canManageSchools(profile.role) && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Register a school</h3>
          <form onSubmit={onAddSchool} className="form-row">
            <input placeholder="School name" value={name} onChange={(e) => setName(e.target.value)} />
            <input placeholder="Region" value={region} onChange={(e) => setRegion(e.target.value)} />
            <button type="submit">Add school</button>
          </form>
        </div>
      )}
    </section>
  );
}
