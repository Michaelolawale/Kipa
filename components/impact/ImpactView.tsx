"use client";

import { useMemo, useState } from "react";
import { costAvoided, impact } from "@/lib/textbooks/logic";
import { useApp } from "@/components/store/AppStore";

const KPIS = [
  { name: "Student retention rate", source: "Requires longitudinal pilot school enrolment records" },
  { name: "Flagged cases receiving support", source: "Computed from Retention interventions log" },
  { name: "Students completing sustainability modules", source: "Requires classroom participation tracking" },
  { name: "Gender gap in participation", source: "Available in the historical gender education dataset" },
];

export default function ImpactView() {
  const { state } = useApp();
  const figures = useMemo(() => impact(state), [state]);
  const [priceInput, setPriceInput] = useState("");
  const unitPrice = priceInput.trim() === "" ? null : Number(priceInput);
  const money = costAvoided(figures.purchasesAvoided, unitPrice);

  const schoolBreakdown = useMemo(() => {
    return state.schools.map((school) => {
      const held = state.books.filter((b) => b.holderSchoolId === school.id);
      const transfersIn = state.events.filter((e) => e.type === "transfer" && e.toSchoolId === school.id).length;
      const transfersOut = state.events.filter((e) => e.type === "transfer" && e.fromSchoolId === school.id).length;
      const requests = state.requests.filter((r) => r.schoolId === school.id);
      const met = requests.reduce((s, r) => s + r.fulfilled, 0);
      const totalReq = requests.reduce((s, r) => s + r.quantity, 0);
      return { school, heldCount: held.length, availableCount: held.filter((b) => b.status === "available").length, transfersIn, transfersOut, met, totalReq };
    });
  }, [state]);

  const flaggedStudents = state.metrics.filter((m) => {
    const score =
      Math.round(Math.min(30, Math.max(0, (90 - m.attendancePct) * 1.5))) +
      Math.round(Math.min(25, Math.max(0, -m.gradeChange * 2.5))) +
      Math.round(Math.min(25, Math.max(0, (m.absences - 4) * 5))) +
      Math.round(Math.min(20, Math.max(0, m.schoolChanges * 10)));
    return score >= 40;
  });
  const flaggedWithSupport = flaggedStudents.filter((m) =>
    state.interventions.some((i) => i.studentId === m.studentId),
  );

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">Resource Impact Engine · Honest Accounting</div>
          <h2>Material reuse, avoided procurement, and capacity preserved</h2>
          <p className="muted">
            Figures reflect live textbook inventory and transfer events in this session. Material recovery, verified
            financial avoidance, and teacher capacity remain strictly separated.
          </p>
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: 16 }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="meta-line" style={{ marginBottom: 6 }}>
            <span>01 · Material Value</span>
          </div>
          <h3>Books recovered &amp; reused</h3>
          <div className="kpi-value" style={{ marginBottom: 6 }}>{figures.reuseTransfers}</div>
          <div className="small muted" style={{ marginBottom: 12 }}>
            Reuse transfers · {(figures.circulationRate * 100).toFixed(0)}% of {figures.booksRegistered} registered
          </div>
          <div className="small muted">
            Estimated paper saved: <strong className="mono">{figures.paperKgSaved.toFixed(1)} kg</strong> (placeholder
            weight per book)
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="meta-line" style={{ marginBottom: 6 }}>
            <span>02 · Financial Value</span>
          </div>
          <h3>Verified purchases avoided</h3>
          <div className="kpi-value" style={{ marginBottom: 6 }}>{figures.purchasesAvoided}</div>
          <div className="small muted" style={{ marginBottom: 12 }}>
            Counted only when a transfer fulfills a logged request
          </div>
          <div className="field" style={{ marginBottom: 8 }}>
            <label htmlFor="unit-price">Verified unit price (optional)</label>
            <input
              id="unit-price"
              type="number"
              min={0}
              step="0.01"
              placeholder="Enter verified book price"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
            />
          </div>
          <div className="small">
            Cost avoided:{" "}
            <strong className="mono">
              {money === null ? "Enter verified unit price above" : money.toFixed(2)}
            </strong>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="meta-line" style={{ marginBottom: 6 }}>
            <span>03 · Capacity Preserved</span>
          </div>
          <h3>Support coverage &amp; capacity</h3>
          <div className="kpi-value" style={{ marginBottom: 6 }}>
            {flaggedWithSupport.length}/{flaggedStudents.length}
          </div>
          <div className="small muted" style={{ marginBottom: 12 }}>
            Flagged students with active/logged interventions
          </div>
          <div className="small muted">
            Teacher hours and classroom capacity are tracked as capacity preserved, never added to cash savings.
          </div>
        </div>
      </div>

      <div className="card">
        <h3>School-by-school circularity summary</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="ranking">
            <thead>
              <tr>
                <th>School</th>
                <th>Region</th>
                <th className="num">Books held</th>
                <th className="num">Available (A/B)</th>
                <th className="num">Received</th>
                <th className="num">Sent out</th>
                <th className="num">Needs met</th>
              </tr>
            </thead>
            <tbody>
              {schoolBreakdown.map((row) => (
                <tr key={row.school.id}>
                  <td style={{ fontWeight: 600 }}>{row.school.name}</td>
                  <td>{row.school.region}</td>
                  <td className="num">{row.heldCount}</td>
                  <td className="num">{row.availableCount}</td>
                  <td className="num">{row.transfersIn}</td>
                  <td className="num">{row.transfersOut}</td>
                  <td className="num">
                    {row.totalReq > 0 ? `${row.met}/${row.totalReq}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>Pilot evaluation measures</h3>
        <table className="ranking">
          <thead>
            <tr>
              <th>Measure</th>
              <th>Data source &amp; pilot requirement</th>
            </tr>
          </thead>
          <tbody>
            {KPIS.map((k) => (
              <tr key={k.name}>
                <td style={{ fontWeight: 500 }}>{k.name}</td>
                <td className="muted">{k.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small" style={{ marginTop: 12, marginBottom: 0 }}>
          Pilot evaluations should compare outcomes against comparison schools before attributing improvements solely to
          KIPA.
        </p>
      </div>
    </section>
  );
}
