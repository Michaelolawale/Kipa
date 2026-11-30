"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { useApp } from "@/components/store/AppStore";
import { useAuth } from "@/components/auth/AuthGate";
import { Icon } from "@/components/ui/Icon";
import { addStudent, studentsAt } from "@/lib/schools/logic";
import { assess, upsertStudentMetrics, type RiskLevel } from "@/lib/retention/logic";
import {
  gradeBook,
  openRequest,
  registerBook,
  suggestMatches,
  transferBook,
  type Grade,
  type MatchSuggestion,
} from "@/lib/textbooks/logic";
import { LESSONS } from "@/lib/learning/content";
import SchoolTrendChart from "@/components/schools/SchoolTrendChart";

type Tab = "overview" | "students" | "inventory" | "reports";
type RiskFilter = "all" | RiskLevel;
type Notice = { kind: "ok" | "err"; text: string } | null;
const GRADES: Grade[] = ["A", "B", "C", "D"];

function RiskTag({ level }: { level: RiskLevel }) {
  if (level === "high") return <span className="status-tag bad">High risk</span>;
  if (level === "medium") return <span className="status-tag warn">Medium risk</span>;
  return <span className="status-tag ok">Low risk</span>;
}

export default function SchoolPortal() {
  const { state, commit } = useApp();
  const { profile, canSwitchPortal, setDemoPortal } = useAuth();

  const activeSchoolId = profile.schoolId ?? state.schools[0]?.id ?? "";
  const school = state.schools.find((s) => s.id === activeSchoolId) ?? state.schools[0] ?? null;

  const [tab, setTab] = useState<Tab>("overview");
  const [notice, setNotice] = useState<Notice>(null);

  // Students tab state
  const [studentQuery, setStudentQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");
  const [newCode, setNewCode] = useState("");
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [mAttendance, setMAttendance] = useState(85);
  const [mGradeChange, setMGradeChange] = useState(-2);
  const [mAbsences, setMAbsences] = useState(3);
  const [mChanges, setMChanges] = useState(0);

  // Inventory tab state
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [regTitle, setRegTitle] = useState("");
  const [regGrade, setRegGrade] = useState<Grade>("A");
  const [gradeChoice, setGradeChoice] = useState<Grade>("A");
  const [reqTitle, setReqTitle] = useState("");
  const [reqQty, setReqQty] = useState(1);

  const roster = useMemo(() => (school ? studentsAt(state, school.id) : []), [state, school]);

  const studentRows = useMemo(() => {
    return roster
      .map((st) => {
        const metrics = state.metrics.find((m) => m.studentId === st.id) ?? null;
        const assessment = metrics ? assess(metrics) : null;
        const interventions = state.interventions.filter((i) => i.studentId === st.id);
        return { student: st, metrics, assessment, interventions };
      })
      .sort((a, b) => (b.assessment?.score ?? -1) - (a.assessment?.score ?? -1));
  }, [roster, state.metrics, state.interventions]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return studentRows.filter((r) => {
      if (q && !r.student.code.toLowerCase().includes(q)) return false;
      if (riskFilter !== "all" && r.assessment?.level !== riskFilter) return false;
      return true;
    });
  }, [studentRows, studentQuery, riskFilter]);

  const schoolBooks = useMemo(
    () => (school ? state.books.filter((b) => b.holderSchoolId === school.id) : []),
    [state.books, school],
  );
  const availableBooks = schoolBooks.filter((b) => b.status === "available");
  const schoolRequests = useMemo(
    () => (school ? state.requests.filter((r) => r.schoolId === school.id) : []),
    [state.requests, school],
  );
  const incomingMatches = useMemo(
    () => (school ? suggestMatches(state).filter((m) => m.toSchoolId === school.id) : []),
    [state, school],
  );

  const selectedBook = schoolBooks.find((b) => b.id === selectedBookId) ?? schoolBooks[0] ?? null;

  useEffect(() => {
    if (!selectedBook) {
      setQrUrl("");
      return;
    }
    let active = true;
    QRCode.toDataURL(selectedBook.qrCode, { width: 140, margin: 1 }).then((url) => {
      if (active) setQrUrl(url);
    });
    return () => {
      active = false;
    };
  }, [selectedBook?.qrCode]);

  const flaggedRows = studentRows.filter(
    (r) => r.assessment && (r.assessment.level === "high" || r.assessment.level === "medium"),
  );
  const flaggedSupported = flaggedRows.filter((r) => r.interventions.length > 0).length;
  const openNeedTotal = schoolRequests.reduce((sum, r) => sum + Math.max(0, r.quantity - r.fulfilled), 0);
  const schoolName = (id: string | null) => state.schools.find((s) => s.id === id)?.name ?? "—";
  const withMetrics = studentRows.filter((r) => r.metrics !== null);
  const currentAttendancePct =
    withMetrics.length > 0
      ? Math.round(withMetrics.reduce((sum, r) => sum + (r.metrics?.attendancePct ?? 0), 0) / withMetrics.length)
      : null;

  function attempt(fn: () => void, okText: string) {
    try {
      fn();
      setNotice({ kind: "ok", text: okText });
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong" });
    }
  }

  function startEditMetrics(studentId: string) {
    const existing = state.metrics.find((m) => m.studentId === studentId);
    setMAttendance(existing?.attendancePct ?? 88);
    setMGradeChange(existing?.gradeChange ?? 0);
    setMAbsences(existing?.absences ?? 2);
    setMChanges(existing?.schoolChanges ?? 0);
    setEditingStudentId(studentId);
  }

  function onSaveMetrics(e: FormEvent) {
    e.preventDefault();
    if (!editingStudentId) return;
    attempt(() => {
      const next = upsertStudentMetrics(
        { metrics: state.metrics, interventions: state.interventions },
        {
          studentId: editingStudentId,
          attendancePct: mAttendance,
          gradeChange: mGradeChange,
          absences: mAbsences,
          schoolChanges: mChanges,
        },
      );
      commit({ metrics: next.metrics });
      setEditingStudentId(null);
    }, "Student term metrics saved and risk score updated.");
  }

  function onAddStudent(e: FormEvent) {
    e.preventDefault();
    if (!school) return;
    attempt(() => {
      const next = addStudent(state, { schoolId: school.id, code: newCode, isDemo: true });
      commit({ students: next.students });
      setNewCode("");
    }, "Pseudonymous student code registered.");
  }

  function onRegisterBook(e: FormEvent) {
    e.preventDefault();
    if (!school) return;
    attempt(() => {
      const next = registerBook(state, {
        title: regTitle,
        holderSchoolId: school.id,
        grade: regGrade,
        at: new Date().toISOString(),
      });
      commit({ books: next.books, events: next.events });
      setSelectedBookId(next.books[next.books.length - 1].id);
      setRegTitle("");
    }, "Textbook registered with QR code.");
  }

  function onGradeSelected(e: FormEvent) {
    e.preventDefault();
    if (!selectedBook) return;
    attempt(() => {
      const next = gradeBook(state, {
        bookId: selectedBook.id,
        grade: gradeChoice,
        at: new Date().toISOString(),
      });
      commit({ books: next.books, events: next.events });
    }, "Textbook condition updated.");
  }

  function onLogNeed(e: FormEvent) {
    e.preventDefault();
    if (!school) return;
    attempt(() => {
      const next = openRequest(state, { schoolId: school.id, title: reqTitle, quantity: reqQty });
      commit({ requests: next.requests });
      setReqTitle("");
      setReqQty(1);
    }, "Textbook need logged.");
  }

  function onAcceptIncoming(m: MatchSuggestion) {
    attempt(() => {
      const next = transferBook(state, {
        bookId: m.bookId,
        toSchoolId: m.toSchoolId,
        requestId: m.requestId,
        at: new Date().toISOString(),
      });
      commit({ books: next.books, events: next.events, requests: next.requests });
    }, `Accepted ${m.title} (${m.qrCode}) from ${schoolName(m.fromSchoolId)}.`);
  }

  if (!school) {
    return (
      <section>
        <div className="card">
          <h2>No school assigned</h2>
          <p className="muted">Ask a ministry administrator to assign your account to a school.</p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">School Administrator Portal</div>
          <h2>{school.name}</h2>
          <div className="meta-line">
            <span>{school.region}</span>
            <span aria-hidden="true">·</span>
            <span>{roster.length} pseudonymous students</span>
            <span aria-hidden="true">·</span>
            <span>{schoolBooks.length} textbooks in stock</span>
          </div>
        </div>

        {canSwitchPortal && (
          <div className="field">
            <label htmlFor="demo-school-picker">{profile.demo ? "Active demonstration school" : "Active school"}</label>
            <select
              id="demo-school-picker"
              value={school.id}
              onChange={(e) => setDemoPortal("school_admin", e.target.value)}
            >
              {state.schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.region})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">Enrolled students</div>
          <div className="kpi-value">{roster.length}</div>
          <div className="kpi-sub">Pseudonymous codes only</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Flagged for review</div>
          <div className="kpi-value">{flaggedRows.length}</div>
          <div className="kpi-sub">Medium or high risk score</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Reusable books ready</div>
          <div className="kpi-value">{availableBooks.length}</div>
          <div className="kpi-sub">Grade A &amp; B in stock</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Unmet book needs</div>
          <div className="kpi-value">{openNeedTotal}</div>
          <div className="kpi-sub">{incomingMatches.length} matched transfer(s) ready</div>
        </div>
      </div>

      <div className="tab-bar" role="tablist" aria-label="School portal sections">
        <button type="button" className={tab === "overview" ? "active" : undefined} onClick={() => setTab("overview")}>
          School Overview
        </button>
        <button type="button" className={tab === "students" ? "active" : undefined} onClick={() => setTab("students")}>
          Students &amp; Risk ({roster.length})
        </button>
        <button type="button" className={tab === "inventory" ? "active" : undefined} onClick={() => setTab("inventory")}>
          Textbook Inventory ({schoolBooks.length})
        </button>
        <button type="button" className={tab === "reports" ? "active" : undefined} onClick={() => setTab("reports")}>
          School Reports
        </button>
      </div>

      {tab === "overview" && (
        <div className="stack">
          <div className="card" style={{ marginBottom: 0 }}>
            <SchoolTrendChart
              schoolId={school.id}
              schoolName={school.name}
              currentEnrollment={roster.length}
              currentAttendancePct={currentAttendancePct}
            />
          </div>

          <div className="grid-2">
            <div className="card">
            <div className="card-header">
              <h3>Students needing attention</h3>
              <Link href="/retention" className="small" style={{ textDecoration: "none", fontWeight: 600 }}>
                Open Retention Queue →
              </Link>
            </div>
            {flaggedRows.length === 0 ? (
              <p className="muted">No students are currently flagged medium or high risk at {school.name}.</p>
            ) : (
              <ul className="clean-list">
                {flaggedRows.map((r) => (
                  <li key={r.student.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <div>
                      <strong className="mono">{r.student.code}</strong>
                      <div className="meta-line">
                        <span>Attendance {r.metrics?.attendancePct}%</span>
                        <span aria-hidden="true">·</span>
                        <span>{r.interventions.length} intervention(s)</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span className="tabular" style={{ fontWeight: 700 }}>{r.assessment?.score}/100</span>
                      {r.assessment && <RiskTag level={r.assessment.level} />}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Matched incoming textbooks</h3>
              <Link href="/textbooks" className="small" style={{ textDecoration: "none", fontWeight: 600 }}>
                Full Exchange →
              </Link>
            </div>
            {incomingMatches.length === 0 ? (
              <p className="muted">No incoming textbook transfer suggestions match {school.name} right now.</p>
            ) : (
              <ul className="clean-list">
                {incomingMatches.map((m) => (
                  <li key={`${m.requestId}-${m.bookId}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <div>
                      <strong>{m.title}</strong>
                      <div className="meta-line">
                        <span className="mono">{m.qrCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>From {schoolName(m.fromSchoolId)}</span>
                      </div>
                    </div>
                    <button type="button" className="emerald sm" onClick={() => onAcceptIncoming(m)}>
                      Receive book
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <hr className="divider" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div>
                <strong>Sustainability Learning Hub</strong>
                <div className="small muted">{LESSONS.length} classroom modules available for teachers</div>
              </div>
              <Link href="/learning" className="small" style={{ textDecoration: "none", fontWeight: 600 }}>
                View lessons →
              </Link>
            </div>
          </div>
          </div>
        </div>
      )}

      {tab === "students" && (
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <h3>School student roster</h3>
              <div className="form-row" style={{ marginBottom: 0 }}>
                <input
                  placeholder="Search student code…"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  style={{ width: 200 }}
                />
                <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value as RiskFilter)}>
                  <option value="all">All risk levels</option>
                  <option value="high">High risk (70+)</option>
                  <option value="medium">Medium risk (40–69)</option>
                  <option value="low">Low risk (&lt;40)</option>
                </select>
              </div>
            </div>

            {filteredStudents.length === 0 ? (
              <p className="muted">No students match the current filter.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="ranking">
                  <thead>
                    <tr>
                      <th>Student code</th>
                      <th className="num">Attendance</th>
                      <th className="num">Grade trend</th>
                      <th className="num">Absences</th>
                      <th className="num">Risk score</th>
                      <th>Status</th>
                      <th className="num">Interventions</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((r) => (
                      <tr key={r.student.id}>
                        <td className="mono" style={{ fontWeight: 600 }}>{r.student.code}</td>
                        <td className="num">{r.metrics ? `${r.metrics.attendancePct}%` : "—"}</td>
                        <td className="num">
                          {r.metrics ? `${r.metrics.gradeChange > 0 ? "+" : ""}${r.metrics.gradeChange}` : "—"}
                        </td>
                        <td className="num">{r.metrics ? r.metrics.absences : "—"}</td>
                        <td className="num" style={{ fontWeight: 700 }}>
                          {r.assessment ? `${r.assessment.score}/100` : "No metrics"}
                        </td>
                        <td>
                          {r.assessment ? (
                            <RiskTag level={r.assessment.level} />
                          ) : (
                            <span className="status-tag neutral">Pending metrics</span>
                          )}
                        </td>
                        <td className="num">{r.interventions.length}</td>
                        <td>
                          <button type="button" className="secondary sm" onClick={() => startEditMetrics(r.student.id)}>
                            {r.metrics ? "Edit metrics" : "Add metrics"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {editingStudentId && (
            <div className="card">
              <div className="card-header">
                <h3>
                  Update term metrics ·{" "}
                  <span className="mono">
                    {roster.find((s) => s.id === editingStudentId)?.code ?? editingStudentId}
                  </span>
                </h3>
                <button type="button" className="secondary sm" onClick={() => setEditingStudentId(null)}>
                  Cancel
                </button>
              </div>
              <form onSubmit={onSaveMetrics}>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="m-att">Attendance (%)</label>
                    <input
                      id="m-att"
                      type="number"
                      min={0}
                      max={100}
                      value={mAttendance}
                      onChange={(e) => setMAttendance(Number(e.target.value))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="m-grade">Grade change vs previous term</label>
                    <input
                      id="m-grade"
                      type="number"
                      value={mGradeChange}
                      onChange={(e) => setMGradeChange(Number(e.target.value))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="m-abs">Absences last term</label>
                    <input
                      id="m-abs"
                      type="number"
                      min={0}
                      value={mAbsences}
                      onChange={(e) => setMAbsences(Number(e.target.value))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="m-chg">School changes</label>
                    <input
                      id="m-chg"
                      type="number"
                      min={0}
                      value={mChanges}
                      onChange={(e) => setMChanges(Number(e.target.value))}
                    />
                  </div>
                </div>
                <button type="submit">Save metrics &amp; recalculate risk</button>
              </form>
            </div>
          )}

          <div className="card">
            <h3>Register pseudonymous student</h3>
            <p className="muted small">
              Never enter real student names. Codes are normalised uppercase and must be unique within {school.name}.
            </p>
            <form onSubmit={onAddStudent} className="form-row" style={{ marginBottom: 0 }}>
              <input
                placeholder="e.g. STU-014"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                style={{ width: 240 }}
              />
              <button type="submit">
                <Icon name="plus" size={16} />
                Add student code
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === "inventory" && (
        <div className="stack">
          <div className="split-wide">
            <div className="card" style={{ overflowX: "auto" }}>
              <h3>Books held at {school.name}</h3>
              {schoolBooks.length === 0 ? (
                <p className="muted">No textbooks registered at this school yet.</p>
              ) : (
                <table className="ranking">
                  <thead>
                    <tr>
                      <th>QR code</th>
                      <th>Title</th>
                      <th>Grade</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schoolBooks.map((b) => (
                      <tr
                        key={b.id}
                        className={`row-click ${selectedBook?.id === b.id ? "row-selected" : ""}`}
                        onClick={() => setSelectedBookId(b.id)}
                      >
                        <td className="mono">{b.qrCode}</td>
                        <td>{b.title}</td>
                        <td>Grade {b.grade ?? "—"}</td>
                        <td>
                          <span
                            className={`status-tag ${
                              b.status === "available" ? "ok" : b.status === "in_repair" ? "warn" : "bad"
                            }`}
                          >
                            {b.status.replace("_", " ")}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="card">
              <h3>Selected book inspection</h3>
              {selectedBook ? (
                <>
                  <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 16 }}>
                    {qrUrl && (
                      <img
                        src={qrUrl}
                        alt={`QR label for ${selectedBook.qrCode}`}
                        width={112}
                        height={112}
                        style={{ border: "1px solid var(--line)", borderRadius: 6 }}
                      />
                    )}
                    <div>
                      <strong>{selectedBook.title}</strong>
                      <div className="mono small muted">{selectedBook.qrCode}</div>
                      <div className="small muted" style={{ marginTop: 4 }}>
                        Current grade: {selectedBook.grade ?? "Ungraded"} · {selectedBook.status.replace("_", " ")}
                      </div>
                    </div>
                  </div>
                  <form onSubmit={onGradeSelected} className="form-row" style={{ marginBottom: 0 }}>
                    <select value={gradeChoice} onChange={(e) => setGradeChoice(e.target.value as Grade)}>
                      <option value="A">Grade A · Excellent (Redistribute)</option>
                      <option value="B">Grade B · Good (Redistribute)</option>
                      <option value="C">Grade C · Fair (Send to repair)</option>
                      <option value="D">Grade D · Unusable (Retire)</option>
                    </select>
                    <button type="submit">Update grade</button>
                  </form>
                </>
              ) : (
                <p className="muted">Select a book from the table to inspect its QR code or update return condition.</p>
              )}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3>Register returned or new textbook</h3>
              <form onSubmit={onRegisterBook} className="form-row" style={{ marginBottom: 0 }}>
                <input
                  placeholder="Title, e.g. Mathematics Grade 5"
                  value={regTitle}
                  onChange={(e) => setRegTitle(e.target.value)}
                  style={{ flex: 1, minWidth: 180 }}
                />
                <select value={regGrade} onChange={(e) => setRegGrade(e.target.value as Grade)}>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      Grade {g}
                    </option>
                  ))}
                </select>
                <button type="submit">Register book</button>
              </form>
            </div>

            <div className="card">
              <h3>Log school textbook need</h3>
              <form onSubmit={onLogNeed} className="form-row">
                <input
                  placeholder="Requested textbook title"
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  style={{ flex: 1, minWidth: 180 }}
                />
                <input
                  type="number"
                  min={1}
                  value={reqQty}
                  onChange={(e) => setReqQty(Number(e.target.value))}
                  style={{ width: 84 }}
                />
                <button type="submit" className="emerald">
                  Log need
                </button>
              </form>
              {schoolRequests.length > 0 && (
                <ul className="clean-list">
                  {schoolRequests.map((r) => (
                    <li key={r.id} className="small">
                      <strong>{r.title}</strong> · <span className="tabular">{r.fulfilled}/{r.quantity}</span> fulfilled
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "reports" && (
        <div className="grid-2">
          <div className="card">
            <h3>Retention &amp; intervention coverage</h3>
            <p className="muted">
              Tracks how many students flagged as medium or high risk have received at least one documented teacher
              intervention.
            </p>
            <div className="kpi-value" style={{ marginBottom: 6 }}>
              {flaggedRows.length > 0 ? `${flaggedSupported} / ${flaggedRows.length}` : "0 / 0"}
            </div>
            <div className="small muted">
              Flagged students with recorded support ({flaggedRows.length ? Math.round((flaggedSupported / flaggedRows.length) * 100) : 0}% coverage)
            </div>
          </div>

          <div className="card">
            <h3>Textbook condition breakdown</h3>
            <p className="muted">Condition grading across all books currently held at {school.name}.</p>
            <ul className="clean-list">
              <li>
                <strong>Available for reuse (Grade A / B):</strong>{" "}
                <span className="tabular">{schoolBooks.filter((b) => b.status === "available").length}</span>
              </li>
              <li>
                <strong>In repair (Grade C):</strong>{" "}
                <span className="tabular">{schoolBooks.filter((b) => b.status === "in_repair").length}</span>
              </li>
              <li>
                <strong>Retired (Grade D):</strong>{" "}
                <span className="tabular">{schoolBooks.filter((b) => b.status === "retired").length}</span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
