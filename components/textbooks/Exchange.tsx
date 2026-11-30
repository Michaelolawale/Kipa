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
  type ExchangeState,
  type Grade,
  type MatchSuggestion,
} from "@/lib/textbooks/logic";
import { useApp } from "@/components/store/AppStore";

type Notice = { kind: "ok" | "err"; text: string } | null;
const GRADES: Grade[] = ["A", "B", "C", "D"];

export default function Exchange() {
  const { state, commit } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(state.books[0]?.id ?? null);
  const [notice, setNotice] = useState<Notice>(null);
  const [qrUrl, setQrUrl] = useState("");

  const [regTitle, setRegTitle] = useState("");
  const [regSchool, setRegSchool] = useState(state.schools[0]?.id ?? "");
  const [regGrade, setRegGrade] = useState<Grade>("A");
  const [scan, setScan] = useState("");
  const [gradeChoice, setGradeChoice] = useState<Grade>("A");
  const [toSchool, setToSchool] = useState(state.schools[1]?.id ?? "");
  const [reqSchool, setReqSchool] = useState(state.schools[0]?.id ?? "");
  const [reqTitle, setReqTitle] = useState("");
  const [reqQty, setReqQty] = useState(1);

  const selected = state.books.find((b) => b.id === selectedId) ?? null;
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
    QRCode.toDataURL(selected.qrCode, { width: 160, margin: 1 }).then((url) => {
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
    }, "Textbook selected.");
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
    }, "Transfer recorded.");
  }

  function applyMatch(m: MatchSuggestion) {
    attempt(() => {
      commit(transferBook(state, { bookId: m.bookId, toSchoolId: m.toSchoolId, requestId: m.requestId, at: now() }));
    }, `${m.title} sent to ${schoolName(m.toSchoolId)}.`);
  }

  function onRequest(e: FormEvent) {
    e.preventDefault();
    attempt(() => {
      commit(openRequest(state, { schoolId: reqSchool, title: reqTitle, quantity: reqQty }));
      setReqTitle("");
      setReqQty(1);
    }, "Request logged.");
  }

  return (
    <section>
      <h2>Textbook Exchange</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Demonstration inventory. Schools and books are sample records, not real data.
      </p>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="card stats">
        <div>
          <div className="stat">{stats.booksRegistered}</div>
          <div className="muted">Books registered</div>
        </div>
        <div>
          <div className="stat">{stats.reuseTransfers}</div>
          <div className="muted">Reuse transfers</div>
        </div>
        <div>
          <div className="stat">{stats.purchasesAvoided}</div>
          <div className="muted">Purchases avoided (request-linked)</div>
        </div>
        <div>
          <div className="stat">{stats.paperKgSaved.toFixed(1)} kg</div>
          <div className="muted">Paper saved (estimate)</div>
        </div>
      </div>
      <p className="muted" style={{ marginTop: -8 }}>
        Paper is estimated at a placeholder weight per book. Circulation rate:{" "}
        {(stats.circulationRate * 100).toFixed(0)}%.
      </p>

      <div className="grid-2">
        <div className="card" style={{ overflowX: "auto" }}>
          <h3 style={{ marginTop: 0 }}>Inventory</h3>
          <table className="ranking">
            <thead>
              <tr>
                <th>QR code</th>
                <th>Title</th>
                <th>School</th>
                <th>Grade</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {state.books.map((b) => (
                <tr
                  key={b.id}
                  className={`row-click ${b.id === selectedId ? "row-selected" : ""}`}
                  onClick={() => setSelectedId(b.id)}
                >
                  <td>{b.qrCode}</td>
                  <td>{b.title}</td>
                  <td>{schoolName(b.holderSchoolId)}</td>
                  <td>{b.grade}</td>
                  <td>
                    <span
                      className={`badge ${b.status === "available" ? "ok" : b.status === "in_repair" ? "warn" : ""}`}
                    >
                      {b.status.replace("_", " ")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Selected textbook</h3>
          {selected ? (
            <>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                {qrUrl && <img src={qrUrl} alt={`QR code ${selected.qrCode}`} width={120} height={120} />}
                <div>
                  <strong>{selected.title}</strong>
                  <div className="muted">{selected.qrCode}</div>
                  <div className="muted">Held by: {schoolName(selected.holderSchoolId)}</div>
                </div>
              </div>

              <form onSubmit={onScan} className="form-row" style={{ marginTop: 16 }}>
                <input
                  placeholder="Type or scan QR code"
                  value={scan}
                  onChange={(e) => setScan(e.target.value)}
                />
                <button type="submit" className="secondary">Find</button>
              </form>
              <p className="muted" style={{ marginTop: 0 }}>
                Typing stands in for a camera scanner. Camera scanning is not built yet.
              </p>

              <form onSubmit={onGrade} className="form-row">
                <label>
                  Return grade{" "}
                  <select value={gradeChoice} onChange={(e) => setGradeChoice(e.target.value as Grade)}>
                    {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </label>
                <button type="submit">Record grade</button>
              </form>

              <form onSubmit={onManualTransfer} className="form-row">
                <label>
                  Send to{" "}
                  <select value={toSchool} onChange={(e) => setToSchool(e.target.value)}>
                    {state.schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
                <button type="submit">Record transfer</button>
              </form>

              <h4>History</h4>
              <ul className="history">
                {history.map((e) => (
                  <li key={e.id}>
                    <span className="muted">{e.at.slice(0, 10)}</span> {e.type}
                    {e.type === "transfer" && <> · {schoolName(e.fromSchoolId)} → {schoolName(e.toSchoolId)}</>}
                    {e.grade && <> · grade {e.grade}</>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="muted">Select a textbook in the inventory.</p>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Suggested transfers</h3>
          {matches.length === 0 && <p className="muted">No suggested transfers right now.</p>}
          {matches.map((m) => (
            <div key={`${m.requestId}-${m.bookId}`} className="match">
              <div>
                <strong>{m.title}</strong> ({m.qrCode})
                <div className="muted">
                  {schoolName(m.fromSchoolId)} → {schoolName(m.toSchoolId)} · for request {m.requestId}
                </div>
              </div>
              <button onClick={() => applyMatch(m)}>Apply</button>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Log a need</h3>
          <form onSubmit={onRequest}>
            <div className="form-row">
              <select value={reqSchool} onChange={(e) => setReqSchool(e.target.value)}>
                {state.schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <input placeholder="Textbook title" value={reqTitle} onChange={(e) => setReqTitle(e.target.value)} />
              <input
                type="number"
                min={1}
                value={reqQty}
                onChange={(e) => setReqQty(Number(e.target.value))}
                style={{ width: 80 }}
              />
              <button type="submit">Log need</button>
            </div>
          </form>
          <h4>Open requests</h4>
          <ul className="history">
            {state.requests.map((r) => (
              <li key={r.id}>
                {schoolName(r.schoolId)} · {r.title} · {r.fulfilled}/{r.quantity} met
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Register a textbook</h3>
        <form onSubmit={onRegister} className="form-row">
          <input placeholder="Textbook title" value={regTitle} onChange={(e) => setRegTitle(e.target.value)} />
          <select value={regSchool} onChange={(e) => setRegSchool(e.target.value)}>
            {state.schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={regGrade} onChange={(e) => setRegGrade(e.target.value as Grade)}>
            {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
          </select>
          <button type="submit">Register</button>
        </form>
      </div>
    </section>
  );
}
