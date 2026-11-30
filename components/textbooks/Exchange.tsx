"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  gradeBook,
  historyFor,
  impact,
  openRequest,
  registerBook,
  suggestMatches,
  transferBook,
  type BookStatus,
  type Grade,
  type MatchSuggestion,
} from "@/lib/textbooks/logic";
import { useApp } from "@/components/store/AppStore";

type Notice = { kind: "ok" | "err"; text: string } | null;
type StatusFilter = "all" | BookStatus;
const GRADES: Grade[] = ["A", "B", "C", "D"];

function BookStatusTag({ status }: { status: BookStatus }) {
  if (status === "available") return <span className="status-tag ok">Available</span>;
  if (status === "in_repair") return <span className="status-tag warn">In repair</span>;
  return <span className="status-tag bad">Retired</span>;
}

export default function Exchange() {
  const { state, commit } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(state.books[0]?.id ?? null);
  const [notice, setNotice] = useState<Notice>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [schoolFilter, setSchoolFilter] = useState("all");

  const [regTitle, setRegTitle] = useState("");
  const [regSchool, setRegSchool] = useState(state.schools[0]?.id ?? "");
  const [regGrade, setRegGrade] = useState<Grade>("A");
  const [scan, setScan] = useState("");
  const [gradeChoice, setGradeChoice] = useState<Grade>("A");
  const [toSchool, setToSchool] = useState(state.schools[1]?.id ?? state.schools[0]?.id ?? "");
  const [reqSchool, setReqSchool] = useState(state.schools[0]?.id ?? "");
  const [reqTitle, setReqTitle] = useState("");
  const [reqQty, setReqQty] = useState(1);

  const filteredBooks = useMemo(() => {
    return state.books.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (schoolFilter !== "all" && b.holderSchoolId !== schoolFilter) return false;
      return true;
    });
  }, [state.books, statusFilter, schoolFilter]);

  const selected = state.books.find((b) => b.id === selectedId) ?? filteredBooks[0] ?? null;
  const matches = useMemo(() => suggestMatches(state), [state]);
  const stats = useMemo(() => impact(state), [state]);
  const history = selected ? historyFor(state, selected.id) : [];
  const schoolName = (id: string | null) => state.schools.find((s) => s.id === id)?.name ?? "—";

  useEffect(() => {
    if (!selected) {
      setQrUrl("");
      return;
    }
    let active = true;
    QRCode.toDataURL(selected.qrCode, { width: 144, margin: 1 }).then((url) => {
      if (active) setQrUrl(url);
    });
    return () => {
      active = false;
    };
  }, [selected?.qrCode]);

  function attempt(action: () => void, okText: string) {
    try {
      action();
      setNotice({ kind: "ok", text: okText });
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong" });
    }
  }

  const now = () => new Date().toISOString();

  function onRegister(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      const next = registerBook(state, { title: regTitle, holderSchoolId: regSchool, grade: regGrade, at: now() });
      commit(next);
      setSelectedId(next.books[next.books.length - 1].id);
      setRegTitle("");
    }, "Textbook registered and QR code generated.");
  }

  function onScan(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      const code = scan.trim().toUpperCase();
      const book = state.books.find((b) => b.qrCode === code);
      if (!book) throw new Error("No textbook with that QR code");
      setSelectedId(book.id);
      setScan("");
    }, "Textbook located by QR code.");
  }

  function onGrade(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      if (!selected) throw new Error("Select a textbook first");
      commit(gradeBook(state, { bookId: selected.id, grade: gradeChoice, at: now() }));
    }, "Return graded and inventory updated.");
  }

  function onManualTransfer(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      if (!selected) throw new Error("Select a textbook first");
      commit(transferBook(state, { bookId: selected.id, toSchoolId: toSchool, requestId: null, at: now() }));
    }, "Transfer recorded in append-only history.");
  }

  function applyMatch(m: MatchSuggestion) {
    attempt(() => {
      commit(transferBook(state, { bookId: m.bookId, toSchoolId: m.toSchoolId, requestId: m.requestId, at: now() }));
    }, `${m.title} transferred to ${schoolName(m.toSchoolId)}.`);
  }

  function onRequest(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      commit(openRequest(state, { schoolId: reqSchool, title: reqTitle, quantity: reqQty }));
      setReqTitle("");
      setReqQty(1);
    }, "Book need logged.");
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">Circular Textbook Exchange · QR Inventory</div>
          <h2>Recover, grade, and redistribute learning materials</h2>
          <p className="muted">
            Demonstration inventory. Grade A and B books remain available for transfer; Grade C goes to repair; Grade D
            is retired. Every transfer is preserved in append-only history.
          </p>
        </div>
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">Books registered</div>
          <div className="kpi-value">{stats.booksRegistered}</div>
          <div className="kpi-sub">Unique QR codes</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Reuse transfers</div>
          <div className="kpi-value">{stats.reuseTransfers}</div>
          <div className="kpi-sub">{(stats.circulationRate * 100).toFixed(0)}% circulation rate</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Purchases avoided</div>
          <div className="kpi-value">{stats.purchasesAvoided}</div>
          <div className="kpi-sub">Request-linked only</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Paper saved (est.)</div>
          <div className="kpi-value">{stats.paperKgSaved.toFixed(1)} kg</div>
          <div className="kpi-sub">Placeholder weight per book</div>
        </div>
      </div>

      <div className="split-wide">
        <div className="card">
          <div className="card-header">
            <h3>Inventory ({filteredBooks.length})</h3>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <select value={schoolFilter} onChange={(e) => setSchoolFilter(e.target.value)}>
                <option value="all">All schools</option>
                {state.schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}>
                <option value="all">All statuses</option>
                <option value="available">Available</option>
                <option value="in_repair">In repair</option>
                <option value="retired">Retired</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="ranking">
              <thead>
                <tr>
                  <th>QR code</th>
                  <th>Title</th>
                  <th>Holding school</th>
                  <th>Grade</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredBooks.map((b) => (
                  <tr
                    key={b.id}
                    className={`row-click ${selected?.id === b.id ? "row-selected" : ""}`}
                    onClick={() => setSelectedId(b.id)}
                  >
                    <td className="mono">{b.qrCode}</td>
                    <td style={{ fontWeight: 500 }}>{b.title}</td>
                    <td>{schoolName(b.holderSchoolId)}</td>
                    <td className="mono">{b.grade ?? "—"}</td>
                    <td><BookStatusTag status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Selected textbook &amp; QR lookup</h3>
          <form onSubmit={onScan} className="form-row">
            <input
              placeholder="Enter QR code, e.g. KIPA-TB-0001"
              value={scan}
              onChange={(e) => setScan(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="secondary sm">Find QR</button>
          </form>

          {selected ? (
            <>
              <div
                style={{
                  display: "flex",
                  gap: 16,
                  alignItems: "center",
                  padding: 14,
                  background: "var(--surface)",
                  borderRadius: 8,
                  marginBottom: 16,
                }}
              >
                {qrUrl && (
                  <img
                    src={qrUrl}
                    alt={`QR code ${selected.qrCode}`}
                    width={108}
                    height={108}
                    style={{ borderRadius: 6, background: "#fff", padding: 4, border: "1px solid var(--line)" }}
                  />
                )}
                <div>
                  <strong style={{ fontSize: 16 }}>{selected.title}</strong>
                  <div className="mono small muted" style={{ marginTop: 2 }}>{selected.qrCode}</div>
                  <div className="small" style={{ marginTop: 6 }}>
                    Held by: <strong>{schoolName(selected.holderSchoolId)}</strong>
                  </div>
                  <div style={{ marginTop: 6 }}>
                    <BookStatusTag status={selected.status} />
                  </div>
                </div>
              </div>

              <form onSubmit={onGrade} className="form-row">
                <select
                  aria-label="Return grade"
                  value={gradeChoice}
                  onChange={(e) => setGradeChoice(e.target.value as Grade)}
                  style={{ flex: 1 }}
                >
                  <option value="A">Grade A · Excellent (Available)</option>
                  <option value="B">Grade B · Good (Available)</option>
                  <option value="C">Grade C · Fair (In repair)</option>
                  <option value="D">Grade D · Unusable (Retire)</option>
                </select>
                <button type="submit" className="sm">Record grade</button>
              </form>

              <form onSubmit={onManualTransfer} className="form-row">
                <select
                  aria-label="Transfer to school"
                  value={toSchool}
                  onChange={(e) => setToSchool(e.target.value)}
                  style={{ flex: 1 }}
                >
                  {state.schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      Send to {s.name}
                    </option>
                  ))}
                </select>
                <button type="submit" className="emerald sm">Transfer</button>
              </form>

              <h4>Circulation history</h4>
              <ul className="clean-list">
                {history.map((e) => (
                  <li key={e.id} className="small">
                    <span className="mono muted" style={{ marginRight: 8 }}>{e.at.slice(0, 10)}</span>
                    <strong style={{ textTransform: "capitalize" }}>{e.type}</strong>
                    {e.type === "transfer" && (
                      <span> · {schoolName(e.fromSchoolId)} → {schoolName(e.toSchoolId)}</span>
                    )}
                    {e.grade && <span> · Grade {e.grade}</span>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="muted">Select a textbook from the inventory table.</p>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>Suggested availability matches</h3>
          <p className="muted small">Matches Grade A/B surplus books to logged open school requests.</p>
          {matches.length === 0 ? (
            <p className="muted">No suggested transfers right now.</p>
          ) : (
            <ul className="clean-list">
              {matches.map((m) => (
                <li key={`${m.requestId}-${m.bookId}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <div>
                    <strong>{m.title}</strong> <span className="mono small muted">({m.qrCode})</span>
                    <div className="small muted">
                      {schoolName(m.fromSchoolId)} → {schoolName(m.toSchoolId)} · Request {m.requestId}
                    </div>
                  </div>
                  <button type="button" className="emerald sm" onClick={() => applyMatch(m)}>
                    Apply match
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3>Log a textbook need</h3>
          <form onSubmit={onRequest} className="form-row">
            <select value={reqSchool} onChange={(e) => setReqSchool(e.target.value)}>
              {state.schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Textbook title"
              value={reqTitle}
              onChange={(e) => setReqTitle(e.target.value)}
              style={{ flex: 1, minWidth: 150 }}
            />
            <input
              type="number"
              min={1}
              value={reqQty}
              onChange={(e) => setReqQty(Number(e.target.value))}
              style={{ width: 76 }}
            />
            <button type="submit" className="sm">Log need</button>
          </form>

          <h4>Open requests ({state.requests.length})</h4>
          <ul className="clean-list">
            {state.requests.map((r) => (
              <li key={r.id} className="small" style={{ display: "flex", justifyContent: "space-between" }}>
                <span>
                  <strong>{schoolName(r.schoolId)}</strong> · {r.title}
                </span>
                <span className="mono">{r.fulfilled}/{r.quantity} met</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Register a new or recovered textbook</h3>
        <form onSubmit={onRegister} className="form-row" style={{ marginBottom: 0 }}>
          <input
            placeholder="Textbook title"
            value={regTitle}
            onChange={(e) => setRegTitle(e.target.value)}
            style={{ flex: 1, minWidth: 200 }}
          />
          <select value={regSchool} onChange={(e) => setRegSchool(e.target.value)}>
            {state.schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select value={regGrade} onChange={(e) => setRegGrade(e.target.value as Grade)}>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>
          <button type="submit">Register &amp; generate QR</button>
        </form>
      </div>
    </section>
  );
}
