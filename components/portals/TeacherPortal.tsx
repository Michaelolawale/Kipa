"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/store/AppStore";
import { useAuth } from "@/components/auth/AuthGate";
import { Icon } from "@/components/ui/Icon";
import {
  assess,
  recordIntervention,
  setInterventionStatus,
  upsertStudentMetrics,
  type InterventionStatus,
  type RiskLevel,
} from "@/lib/retention/logic";
import { LESSONS } from "@/lib/learning/content";

type Tab = "alerts" | "followups" | "lessons";
type AlertFilter = "all" | "high" | "medium" | "low";
type StatusFilter = "all" | InterventionStatus;
type Notice = { kind: "ok" | "err"; text: string } | null;

const STATUSES: InterventionStatus[] = ["open", "in_progress", "closed"];

function RiskTag({ level }: { level: RiskLevel }) {
  if (level === "high") return <span className="status-tag bad">High priority</span>;
  if (level === "medium") return <span className="status-tag warn">Medium priority</span>;
  return <span className="status-tag ok">Low risk</span>;
}

function StatusTag({ status }: { status: InterventionStatus }) {
  if (status === "closed") return <span className="status-tag ok">Closed</span>;
  if (status === "in_progress") return <span className="status-tag warn">In progress</span>;
  return <span className="status-tag bad">Open</span>;
}

const SUGGESTED_ACTIONS: Record<RiskLevel, string[]> = {
  high: [
    "Schedule immediate 1-on-1 student check-in and guardian outreach",
    "Assess learning support needs and confirm textbook access",
  ],
  medium: [
    "Monitor attendance over next two weeks and assign peer/reading support",
    "Check for transport or material barriers with guardian",
  ],
  low: [
    "Continue routine classroom attendance check-ins",
  ],
};

export default function TeacherPortal() {
  const { state, commit } = useApp();
  const { profile } = useAuth();

  const [tab, setTab] = useState<Tab>("alerts");
  const [schoolFilter, setSchoolFilter] = useState<string>(profile.schoolId ?? "all");
  const [alertFilter, setAlertFilter] = useState<AlertFilter>("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [notice, setNotice] = useState<Notice>(null);

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [actionText, setActionText] = useState("");
  const [showMetricEditor, setShowMetricEditor] = useState(false);
  const [mAttendance, setMAttendance] = useState(85);
  const [mGradeChange, setMGradeChange] = useState(0);
  const [mAbsences, setMAbsences] = useState(3);
  const [mChanges, setMChanges] = useState(0);

  const rows = useMemo(() => {
    return state.students
      .filter((st) => schoolFilter === "all" || st.schoolId === schoolFilter)
      .map((st) => {
        const school = state.schools.find((s) => s.id === st.schoolId);
        const metrics = state.metrics.find((m) => m.studentId === st.id) ?? null;
        const assessment = metrics ? assess(metrics) : null;
        const interventions = state.interventions.filter((i) => i.studentId === st.id);
        return { student: st, school, metrics, assessment, interventions };
      })
      .sort((a, b) => (b.assessment?.score ?? -1) - (a.assessment?.score ?? -1));
  }, [state, schoolFilter]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !r.student.code.toLowerCase().includes(q)) return false;
      if (alertFilter !== "all" && r.assessment?.level !== alertFilter) return false;
      return true;
    });
  }, [rows, search, alertFilter]);

  const activeRow = rows.find((r) => r.student.id === selectedStudentId) ?? filteredRows[0] ?? null;

  const allFollowups = useMemo(() => {
    const studentMap = new Map(state.students.map((s) => [s.id, s]));
    const schoolMap = new Map(state.schools.map((s) => [s.id, s]));
    return [...state.interventions]
      .reverse()
      .filter((i) => {
        const st = studentMap.get(i.studentId);
        if (!st) return false;
        if (schoolFilter !== "all" && st.schoolId !== schoolFilter) return false;
        if (statusFilter !== "all" && i.status !== statusFilter) return false;
        return true;
      })
      .map((i) => {
        const st = studentMap.get(i.studentId)!;
        const sc = schoolMap.get(st.schoolId);
        return { intervention: i, student: st, schoolName: sc?.name ?? "—" };
      });
  }, [state.interventions, state.students, state.schools, schoolFilter, statusFilter]);

  const highCount = rows.filter((r) => r.assessment?.level === "high").length;
  const mediumCount = rows.filter((r) => r.assessment?.level === "medium").length;
  const openFollowupCount = state.interventions.filter((i) => i.status !== "closed").length;

  function attempt(fn: () => void, okText: string) {
    try {
      fn();
      setNotice({ kind: "ok", text: okText });
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong" });
    }
  }

  function selectStudent(id: string) {
    setSelectedStudentId(id);
    setShowMetricEditor(false);
    const m = state.metrics.find((item) => item.studentId === id);
    if (m) {
      setMAttendance(m.attendancePct);
      setMGradeChange(m.gradeChange);
      setMAbsences(m.absences);
      setMChanges(m.schoolChanges);
    }
  }

  function onRecordIntervention(e: FormEvent) {
    e.preventDefault();
    if (!activeRow) return;
    attempt(() => {
      const next = recordIntervention(
        { metrics: state.metrics, interventions: state.interventions },
        { studentId: activeRow.student.id, action: actionText, at: new Date().toISOString() },
      );
      commit({ interventions: next.interventions });
      setActionText("");
    }, `Follow-up recorded for ${activeRow.student.code}.`);
  }

  function onUpdateStatus(id: string, status: InterventionStatus) {
    attempt(() => {
      const next = setInterventionStatus(
        { metrics: state.metrics, interventions: state.interventions },
        { id, status },
      );
      commit({ interventions: next.interventions });
    }, "Intervention status updated.");
  }

  function onSaveMetrics(e: FormEvent) {
    e.preventDefault();
    if (!activeRow) return;
    attempt(() => {
      const next = upsertStudentMetrics(
        { metrics: state.metrics, interventions: state.interventions },
        {
          studentId: activeRow.student.id,
          attendancePct: mAttendance,
          gradeChange: mGradeChange,
          absences: mAbsences,
          schoolChanges: mChanges,
        },
      );
      commit({ metrics: next.metrics });
      setShowMetricEditor(false);
    }, "Term indicators updated.");
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">Teacher Retention &amp; Classroom Portal</div>
          <h2>My students and early-warning cases</h2>
          <p className="muted">
            Scores are rules-based decision support signals from demonstration records. Teachers review every factor and
            decide the right support; scores never trigger automatic or punitive decisions.
          </p>
        </div>

        {!profile.schoolId && (
          <div className="field">
            <label htmlFor="teacher-school-filter">Filter by school</label>
            <select
              id="teacher-school-filter"
              value={schoolFilter}
              onChange={(e) => setSchoolFilter(e.target.value)}
            >
              <option value="all">All schools ({state.students.length} students)</option>
              {state.schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">My students</div>
          <div className="kpi-value">{rows.length}</div>
          <div className="kpi-sub">Pseudonymous codes</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">High priority (70+)</div>
          <div className="kpi-value" style={{ color: highCount > 0 ? "var(--crimson)" : undefined }}>
            {highCount}
          </div>
          <div className="kpi-sub">Immediate teacher review</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Medium priority (40–69)</div>
          <div className="kpi-value" style={{ color: mediumCount > 0 ? "var(--amber)" : undefined }}>
            {mediumCount}
          </div>
          <div className="kpi-sub">Watchlist &amp; check-in</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Active follow-ups</div>
          <div className="kpi-value">{openFollowupCount}</div>
          <div className="kpi-sub">Open or in progress</div>
        </div>
      </div>

      <div className="tab-bar" role="tablist" aria-label="Teacher portal sections">
        <button type="button" className={tab === "alerts" ? "active" : undefined} onClick={() => setTab("alerts")}>
          Retention Alerts &amp; Profiles
        </button>
        <button type="button" className={tab === "followups" ? "active" : undefined} onClick={() => setTab("followups")}>
          Follow-up Activities ({allFollowups.length})
        </button>
        <button type="button" className={tab === "lessons" ? "active" : undefined} onClick={() => setTab("lessons")}>
          Sustainability Lessons ({LESSONS.length})
        </button>
      </div>

      {tab === "alerts" && (
        <div className="split-wide">
          <div className="card">
            <div className="card-header">
              <h3>Student retention watchlist</h3>
              <div className="form-row" style={{ marginBottom: 0 }}>
                <input
                  placeholder="Find student code…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ width: 165 }}
                />
                <select value={alertFilter} onChange={(e) => setAlertFilter(e.target.value as AlertFilter)}>
                  <option value="all">All tiers</option>
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low risk</option>
                </select>
              </div>
            </div>

            {filteredRows.length === 0 ? (
              <p className="muted">No students match the selected filter.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="ranking">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>School</th>
                      <th className="num">Attendance</th>
                      <th className="num">Score</th>
                      <th>Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((r) => (
                      <tr
                        key={r.student.id}
                        className={`row-click ${activeRow?.student.id === r.student.id ? "row-selected" : ""}`}
                        onClick={() => selectStudent(r.student.id)}
                      >
                        <td className="mono" style={{ fontWeight: 600 }}>{r.student.code}</td>
                        <td>{r.school?.name ?? "—"}</td>
                        <td className="num">{r.metrics ? `${r.metrics.attendancePct}%` : "—"}</td>
                        <td className="num" style={{ fontWeight: 700 }}>
                          {r.assessment ? `${r.assessment.score}/100` : "—"}
                        </td>
                        <td>
                          {r.assessment ? (
                            <RiskTag level={r.assessment.level} />
                          ) : (
                            <span className="status-tag neutral">No data</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            {activeRow ? (
              <>
                <div className="score-hero">
                  <div>
                    <div className="meta-line" style={{ marginBottom: 4 }}>
                      <span>DEMO RECORD</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeRow.school?.name}</span>
                    </div>
                    <h3 className="mono" style={{ margin: 0, fontSize: 20 }}>{activeRow.student.code}</h3>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="score-big">
                      {activeRow.assessment ? `${activeRow.assessment.score}/100` : "—"}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      {activeRow.assessment && <RiskTag level={activeRow.assessment.level} />}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <h4 style={{ margin: 0 }}>Contributing indicators</h4>
                  <button
                    type="button"
                    className="secondary sm"
                    onClick={() => {
                      if (!showMetricEditor && activeRow.metrics) {
                        setMAttendance(activeRow.metrics.attendancePct);
                        setMGradeChange(activeRow.metrics.gradeChange);
                        setMAbsences(activeRow.metrics.absences);
                        setMChanges(activeRow.metrics.schoolChanges);
                      }
                      setShowMetricEditor((v) => !v);
                    }}
                  >
                    <Icon name="sliders" size={14} />
                    {showMetricEditor ? "Close metrics" : "Update term metrics"}
                  </button>
                </div>

                {showMetricEditor && (
                  <form
                    onSubmit={onSaveMetrics}
                    style={{
                      padding: 14,
                      background: "var(--surface)",
                      borderRadius: 8,
                      marginBottom: 14,
                    }}
                  >
                    <div className="form-grid" style={{ marginBottom: 10 }}>
                      <div className="field">
                        <label>Attendance (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={mAttendance}
                          onChange={(e) => setMAttendance(Number(e.target.value))}
                        />
                      </div>
                      <div className="field">
                        <label>Grade trend</label>
                        <input
                          type="number"
                          value={mGradeChange}
                          onChange={(e) => setMGradeChange(Number(e.target.value))}
                        />
                      </div>
                      <div className="field">
                        <label>Absences</label>
                        <input
                          type="number"
                          min={0}
                          value={mAbsences}
                          onChange={(e) => setMAbsences(Number(e.target.value))}
                        />
                      </div>
                      <div className="field">
                        <label>School changes</label>
                        <input
                          type="number"
                          min={0}
                          value={mChanges}
                          onChange={(e) => setMChanges(Number(e.target.value))}
                        />
                      </div>
                    </div>
                    <button type="submit" className="sm">Save &amp; recalculate</button>
                  </form>
                )}

                {activeRow.assessment ? (
                  activeRow.assessment.factors.length === 0 ? (
                    <p className="muted small">No risk factors triggered above thresholds.</p>
                  ) : (
                    <div style={{ marginBottom: 16 }}>
                      {activeRow.assessment.factors.map((f) => (
                        <div key={f.label} className="factor-row">
                          <span className="small">{f.label}</span>
                          <strong className="mono small" style={{ color: "var(--crimson)" }}>
                            +{f.points} pts
                          </strong>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <p className="muted small">No term metrics logged yet for this student.</p>
                )}

                {activeRow.assessment && (
                  <>
                    <h4>Suggested teacher actions</h4>
                    <ul className="history small">
                      {SUGGESTED_ACTIONS[activeRow.assessment.level].map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </>
                )}

                <h4>Intervention records ({activeRow.interventions.length})</h4>
                {activeRow.interventions.length === 0 ? (
                  <p className="muted small">No interventions logged yet.</p>
                ) : (
                  <ul className="clean-list" style={{ marginBottom: 14 }}>
                    {activeRow.interventions.map((i) => (
                      <li key={i.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                        <div>
                          <div style={{ fontWeight: 500 }}>{i.action}</div>
                          <div className="small muted">{i.at.slice(0, 10)}</div>
                        </div>
                        <select
                          aria-label={`Status for ${i.action}`}
                          value={i.status}
                          onChange={(e) => onUpdateStatus(i.id, e.target.value as InterventionStatus)}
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
                )}

                <form onSubmit={onRecordIntervention} className="form-row" style={{ marginBottom: 0 }}>
                  <input
                    placeholder="Record support action (e.g. Guardian call, reading support)"
                    value={actionText}
                    onChange={(e) => setActionText(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="submit">Log action</button>
                </form>
              </>
            ) : (
              <p className="muted">Select a student from the watchlist to view their case profile.</p>
            )}
          </div>
        </div>
      )}

      {tab === "followups" && (
        <div className="card">
          <div className="card-header">
            <h3>Teacher follow-up activities</h3>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}>
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {allFollowups.length === 0 ? (
            <p className="muted">No follow-up interventions match the selected filter.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="ranking">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Student</th>
                    <th>School</th>
                    <th>Intervention action</th>
                    <th>Status</th>
                    <th>Update</th>
                  </tr>
                </thead>
                <tbody>
                  {allFollowups.map(({ intervention, student, schoolName }) => (
                    <tr key={intervention.id}>
                      <td className="mono small">{intervention.at.slice(0, 10)}</td>
                      <td className="mono" style={{ fontWeight: 600 }}>{student.code}</td>
                      <td>{schoolName}</td>
                      <td>{intervention.action}</td>
                      <td><StatusTag status={intervention.status} /></td>
                      <td>
                        <select
                          aria-label={`Change status for ${student.code}`}
                          value={intervention.status}
                          onChange={(e) => onUpdateStatus(intervention.id, e.target.value as InterventionStatus)}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "lessons" && (
        <div className="grid-2">
          {LESSONS.map((lesson) => (
            <div key={lesson.id} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div className="meta-line" style={{ marginBottom: 6 }}>
                  <span>{lesson.minutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span>{lesson.questions.length} class quiz questions</span>
                </div>
                <h3>{lesson.title}</h3>
                <p className="muted">{lesson.summary}</p>
                <ul className="history small">
                  {lesson.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
              <div>
                <Link href="/learning" className="open-hint" style={{ textDecoration: "none" }}>
                  Present lesson in Sustainability Hub →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
