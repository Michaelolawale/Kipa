"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/store/AppStore";
import { useAuth } from "@/components/auth/AuthGate";
import { Icon } from "@/components/ui/Icon";
import { addSchool, addStudent, studentsAt } from "@/lib/schools/logic";
import { assess } from "@/lib/retention/logic";
import { canManageSchools, canRegisterStudents } from "@/lib/auth/roles";
import SchoolTrendChart from "@/components/schools/SchoolTrendChart";

type Notice = { kind: "ok" | "err"; text: string } | null;

export default function SchoolsView() {
  const { state, commit } = useApp();
  const { profile, canSwitchPortal, setDemoPortal } = useAuth();
  const router = useRouter();

  const [selectedId, setSelectedId] = useState<string | null>(state.schools[0]?.id ?? null);
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [notice, setNotice] = useState<Notice>(null);

  const [name, setName] = useState("");
  const [region, setRegion] = useState("");
  const [code, setCode] = useState("");

  const regions = useMemo(
    () => Array.from(new Set(state.schools.map((s) => s.region))).sort(),
    [state.schools],
  );

  const filteredSchools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.schools.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q) && !s.region.toLowerCase().includes(q)) return false;
      if (regionFilter !== "all" && s.region !== regionFilter) return false;
      return true;
    });
  }, [state.schools, search, regionFilter]);

  const selected = state.schools.find((s) => s.id === selectedId) ?? filteredSchools[0] ?? null;
  const roster = selected ? studentsAt(state, selected.id) : [];
  const selectedBooks = selected ? state.books.filter((b) => b.holderSchoolId === selected.id) : [];
  const selectedNeeds = selected ? state.requests.filter((r) => r.schoolId === selected.id) : [];

  const schoolMetricsMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of state.metrics) {
      map.set(m.studentId, assess(m).score);
    }
    return map;
  }, [state.metrics]);

  const selectedAttendancePct = useMemo(() => {
    if (!roster.length) return null;
    const rosterIds = new Set(roster.map((st) => st.id));
    const list = state.metrics.filter((m) => rosterIds.has(m.studentId));
    if (!list.length) return null;
    return Math.round(list.reduce((sum, m) => sum + m.attendancePct, 0) / list.length);
  }, [roster, state.metrics]);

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
    }, "School registered.");
  }

  function onAddStudent(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      if (!selected) throw new Error("Select a school first");
      commit(addStudent(state, { schoolId: selected.id, code, isDemo: true }));
      setCode("");
    }, "Pseudonymous student code added.");
  }

  function openInSchoolPortal(schoolId: string) {
    setDemoPortal("school_admin", schoolId);
    router.push("/dashboard");
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">School Directory &amp; Pseudonymous Rosters</div>
          <h2>Schools across the network</h2>
          <p className="muted">
            Students are identified solely by pseudonymous codes, never real names. Select any school to inspect its
            roster, risk summary, and textbook inventory.
          </p>
        </div>
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">Registered schools</div>
          <div className="kpi-value">{state.schools.length}</div>
          <div className="kpi-sub">{regions.length} active region(s)</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Enrolled student codes</div>
          <div className="kpi-value">{state.students.length}</div>
          <div className="kpi-sub">Demonstration records</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Books in school stock</div>
          <div className="kpi-value">{state.books.length}</div>
          <div className="kpi-sub">{state.books.filter((b) => b.status === "available").length} ready to circulate</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Open book requests</div>
          <div className="kpi-value">
            {state.requests.reduce((sum, r) => sum + Math.max(0, r.quantity - r.fulfilled), 0)}
          </div>
          <div className="kpi-sub">Across {state.requests.length} request(s)</div>
        </div>
      </div>

      <div className="split-wide">
        <div className="card">
          <div className="card-header">
            <h3>Directory ({filteredSchools.length})</h3>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <input
                placeholder="Filter schools…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: 165 }}
              />
              <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
                <option value="all">All regions</option>
                {regions.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="ranking">
              <thead>
                <tr>
                  <th>School</th>
                  <th>Region</th>
                  <th className="num">Students</th>
                  <th className="num">Books</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchools.map((s) => {
                  const stuCount = studentsAt(state, s.id).length;
                  const bookCount = state.books.filter((b) => b.holderSchoolId === s.id).length;
                  return (
                    <tr
                      key={s.id}
                      className={`row-click ${selected?.id === s.id ? "row-selected" : ""}`}
                      onClick={() => setSelectedId(s.id)}
                    >
                      <td>
                        <strong>{s.name}</strong>
                      </td>
                      <td>{s.region}</td>
                      <td className="num">{stuCount}</td>
                      <td className="num">{bookCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          {selected ? (
            <>
              <div className="card-header">
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span>{selected.region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{roster.length} students</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedBooks.length} textbooks</span>
                  </div>
                  <h3 style={{ margin: 0 }}>{selected.name}</h3>
                </div>
                {canSwitchPortal && (
                  <button type="button" className="secondary sm" onClick={() => openInSchoolPortal(selected.id)}>
                    Open School Portal
                  </button>
                )}
              </div>

              <h4>Student roster</h4>
              {roster.length === 0 ? (
                <p className="muted small">No students registered at this school yet.</p>
              ) : (
                <ul className="clean-list" style={{ marginBottom: 14 }}>
                  {roster.map((st) => {
                    const score = schoolMetricsMap.get(st.id);
                    return (
                      <li key={st.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="mono" style={{ fontWeight: 600 }}>{st.code}</span>
                        {score !== undefined ? (
                          <span className={`status-tag ${score >= 70 ? "bad" : score >= 40 ? "warn" : "ok"}`}>
                            Risk {score}/100
                          </span>
                        ) : (
                          <span className="status-tag neutral">No metrics</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {canRegisterStudents(profile.role) && (
                <form onSubmit={onAddStudent} className="form-row">
                  <input
                    placeholder="Pseudonymous code, e.g. STU-014"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="submit" className="sm">
                    <Icon name="plus" size={14} />
                    Add student
                  </button>
                </form>
              )}

              <hr className="divider" />
              <SchoolTrendChart
                schoolId={selected.id}
                schoolName={selected.name}
                currentEnrollment={roster.length}
                currentAttendancePct={selectedAttendancePct}
                compact
              />

              <hr className="divider" />
              <h4>Textbook summary</h4>
              <div className="meta-line">
                <span>{selectedBooks.filter((b) => b.status === "available").length} available</span>
                <span aria-hidden="true">·</span>
                <span>{selectedBooks.filter((b) => b.status === "in_repair").length} in repair</span>
                <span aria-hidden="true">·</span>
                <span>{selectedNeeds.length} open need(s)</span>
              </div>
            </>
          ) : (
            <p className="muted">Select a school from the directory.</p>
          )}
        </div>
      </div>

      {canManageSchools(profile.role) && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Register a new school</h3>
          <p className="muted small">Available to ministry planners. Demonstration schools are marked automatically.</p>
          <form onSubmit={onAddSchool} className="form-row" style={{ marginBottom: 0 }}>
            <input
              placeholder="School name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ flex: 1, minWidth: 200 }}
            />
            <input
              placeholder="Region, e.g. Region A"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              style={{ width: 200 }}
            />
            <button type="submit">Add school</button>
          </form>
        </div>
      )}
    </section>
  );
}
