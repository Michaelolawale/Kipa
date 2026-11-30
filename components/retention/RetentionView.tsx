"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  assess,
  recordIntervention,
  setInterventionStatus,
  upsertStudentMetrics,
  type InterventionStatus,
  type RiskLevel,
} from "@/lib/retention/logic";
import { useApp } from "@/components/store/AppStore";
import { useAuth } from "@/components/auth/AuthGate";
import { Icon } from "@/components/ui/Icon";

type Notice = { kind: "ok" | "err"; text: string } | null;
type TierFilter = "all" | RiskLevel;
const STATUSES: InterventionStatus[] = ["open", "in_progress", "closed"];

function RiskTag({ level }: { level: RiskLevel }) {
  if (level === "high") return <span className="status-tag bad">High risk</span>;
  if (level === "medium") return <span className="status-tag warn">Medium risk</span>;
  return <span className="status-tag ok">Low risk</span>;
}

export default function RetentionView() {
  const { state, commit } = useApp();
  const { profile, canSwitchPortal, setDemoPortal } = useAuth();
  const router = useRouter();

  const [notice, setNotice] = useState<Notice>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<TierFilter>("all");
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");

  const [editingMetrics, setEditingMetrics] = useState(false);
  const [mAttendance, setMAttendance] = useState(85);
  const [mGradeChange, setMGradeChange] = useState(0);
  const [mAbsences, setMAbsences] = useState(3);
  const [mChanges, setMChanges] = useState(0);

  const rows = useMemo(
    () =>
      state.metrics
        .map((m) => {
          const student = state.students.find((s) => s.id === m.studentId);
          const school = state.schools.find((s) => s.id === student?.schoolId);
          return {
            metrics: m,
            assessment: assess(m),
            code: student?.code ?? m.studentId,
            school: school?.name ?? "—",
          };
        })
        .sort((a, b) => b.assessment.score - a.assessment.score),
    [state],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !r.code.toLowerCase().includes(q) && !r.school.toLowerCase().includes(q)) return false;
      if (tierFilter !== "all" && r.assessment.level !== tierFilter) return false;
      return true;
    });
  }, [rows, search, tierFilter]);

  const selected = rows.find((r) => r.assessment.studentId === selectedId) ?? filtered[0] ?? null;
  const selectedInterventions = selected
    ? state.interventions.filter((i) => i.studentId === selected.assessment.studentId)
    : [];

  function attempt(fn: () => void, okText: string) {
    try {
      fn();
      setNotice({ kind: "ok", text: okText });
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong" });
    }
  }

  function onSelectStudent(studentId: string) {
    setSelectedId(studentId);
    setEditingMetrics(false);
    const m = state.metrics.find((x) => x.studentId === studentId);
    if (m) {
      setMAttendance(m.attendancePct);
      setMGradeChange(m.gradeChange);
      setMAbsences(m.absences);
      setMChanges(m.schoolChanges);
    }
  }

  function onRecord(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      if (!selected) throw new Error("Select a student first");
      commit(
        recordIntervention(state, {
          studentId: selected.assessment.studentId,
          action,
          at: new Date().toISOString(),
        }),
      );
      setAction("");
    }, "Intervention recorded.");
  }

  function onSaveMetrics(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    attempt(() => {
      const next = upsertStudentMetrics(state, {
        studentId: selected.assessment.studentId,
        attendancePct: mAttendance,
        gradeChange: mGradeChange,
        absences: mAbsences,
        schoolChanges: mChanges,
      });
      commit({ metrics: next.metrics });
      setEditingMetrics(false);
    }, "Term indicators updated and risk score recalculated.");
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">Early Warning &amp; Teacher Retention</div>
          <h2>Explainable student risk &amp; interventions</h2>
          <p className="muted">
            Rules-based demonstration scoring—not a trained prediction. Every point comes from an auditable rule and
            supports teacher judgement without automatic punitive decisions.
          </p>
        </div>

        {canSwitchPortal && profile.role !== "teacher" && (
          <button
            type="button"
            className="secondary sm"
            onClick={() => {
              setDemoPortal("teacher");
              router.push("/dashboard");
            }}
          >
            Open Teacher Portal
          </button>
        )}
      </div>

      <div className="notice info">
        Scoring rules: attendance below 90% (up to 30 pts), grade decline vs previous term (up to 25 pts), absences above
        4 (up to 25 pts), and school changes (up to 20 pts). 40+ is medium risk; 70+ is high risk.
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="split-wide">
        <div className="card">
          <div className="card-header">
            <h3>Students by risk ({filtered.length})</h3>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <input
                placeholder="Search code or school…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: 170 }}
              />
              <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value as TierFilter)}>
                <option value="all">All tiers</option>
                <option value="high">High (70+)</option>
                <option value="medium">Medium (40–69)</option>
                <option value="low">Low (&lt;40)</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="ranking">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>School</th>
                  <th className="num">Attendance</th>
                  <th className="num">Score</th>
                  <th>Level</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr
                    key={r.assessment.studentId}
                    className={`row-click ${selected?.assessment.studentId === r.assessment.studentId ? "row-selected" : ""}`}
                    onClick={() => onSelectStudent(r.assessment.studentId)}
                  >
                    <td className="mono" style={{ fontWeight: 600 }}>{r.code}</td>
                    <td>{r.school}</td>
                    <td className="num">{r.metrics.attendancePct}%</td>
                    <td className="num" style={{ fontWeight: 700 }}>{r.assessment.score}/100</td>
                    <td><RiskTag level={r.assessment.level} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          {selected ? (
            <>
              <div className="score-hero">
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span>DEMO RECORD</span>
                    <span aria-hidden="true">·</span>
                    <span>{selected.school}</span>
                  </div>
                  <h3 className="mono" style={{ margin: 0, fontSize: 20 }}>{selected.code}</h3>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="score-big">{selected.assessment.score}/100</div>
                  <div style={{ marginTop: 6 }}><RiskTag level={selected.assessment.level} /></div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <h4 style={{ margin: 0 }}>Why this score</h4>
                <button
                  type="button"
                  className="secondary sm"
                  onClick={() => {
                    if (!editingMetrics) {
                      setMAttendance(selected.metrics.attendancePct);
                      setMGradeChange(selected.metrics.gradeChange);
                      setMAbsences(selected.metrics.absences);
                      setMChanges(selected.metrics.schoolChanges);
                    }
                    setEditingMetrics((v) => !v);
                  }}
                >
                  <Icon name="sliders" size={14} />
                  {editingMetrics ? "Close editor" : "Update metrics"}
                </button>
              </div>

              {editingMetrics && (
                <form
                  onSubmit={onSaveMetrics}
                  style={{ padding: 14, background: "var(--surface)", borderRadius: 8, marginBottom: 14 }}
                >
                  <div className="form-grid" style={{ marginBottom: 10 }}>
                    <div className="field">
                      <label>Attendance (%)</label>
                      <input type="number" min={0} max={100} value={mAttendance} onChange={(e) => setMAttendance(Number(e.target.value))} />
                    </div>
                    <div className="field">
                      <label>Grade change</label>
                      <input type="number" value={mGradeChange} onChange={(e) => setMGradeChange(Number(e.target.value))} />
                    </div>
                    <div className="field">
                      <label>Absences</label>
                      <input type="number" min={0} value={mAbsences} onChange={(e) => setMAbsences(Number(e.target.value))} />
                    </div>
                    <div className="field">
                      <label>School changes</label>
                      <input type="number" min={0} value={mChanges} onChange={(e) => setMChanges(Number(e.target.value))} />
                    </div>
                  </div>
                  <button type="submit" className="sm">Save &amp; recalculate</button>
                </form>
              )}

              {selected.assessment.factors.length === 0 ? (
                <p className="muted small">No risk factors recorded above thresholds.</p>
              ) : (
                <div style={{ marginBottom: 16 }}>
                  {selected.assessment.factors.map((f) => (
                    <div key={f.label} className="factor-row">
                      <span className="small">{f.label}</span>
                      <strong className="mono small" style={{ color: "var(--crimson)" }}>+{f.points} pts</strong>
                    </div>
                  ))}
                </div>
              )}

              <h4>Interventions ({selectedInterventions.length})</h4>
              {selectedInterventions.length === 0 && <p className="muted small">None recorded yet.</p>}
              <ul className="clean-list" style={{ marginBottom: 14 }}>
                {selectedInterventions.map((i) => (
                  <li key={i.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{i.action}</div>
                      <div className="small muted">{i.at.slice(0, 10)}</div>
                    </div>
                    <select
                      value={i.status}
                      onChange={(e) =>
                        attempt(
                          () =>
                            commit(
                              setInterventionStatus(state, {
                                id: i.id,
                                status: e.target.value as InterventionStatus,
                              }),
                            ),
                          "Status updated.",
                        )
                      }
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>

              <form onSubmit={onRecord} className="form-row" style={{ marginBottom: 0 }}>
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
