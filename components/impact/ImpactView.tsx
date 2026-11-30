"use client";

import { useMemo, useState } from "react";
import { costAvoided, impact } from "@/lib/textbooks/logic";
import { useApp } from "@/components/store/AppStore";

// Keeps the three kinds of value separate, as the concept doc requires.
const KPIS = [
  { name: "Student retention rate", source: "Needs pilot school records" },
  { name: "Flagged cases receiving support", source: "Needs intervention records" },
  { name: "Students completing sustainability modules", source: "Needs learning-hub data" },
  { name: "Gender gap in participation", source: "Available in the gender dataset (regional, historical)" },
];

export default function ImpactView() {
  const { state } = useApp();
  const figures = useMemo(() => impact(state), [state]);
  const [priceInput, setPriceInput] = useState("");
  const unitPrice = priceInput.trim() === "" ? null : Number(priceInput);
  const money = costAvoided(figures.purchasesAvoided, unitPrice);

  return (
    <section>
      <h2>Impact</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Figures come from the textbook inventory stored in this system. Real impact needs pilot data.
      </p>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Material</h3>
          <p className="muted">Textbooks recovered and reused.</p>
          <div className="stat">{figures.reuseTransfers}</div>
          <div className="muted">reuse transfers</div>
          <p className="muted">
            Circulation rate: {(figures.circulationRate * 100).toFixed(0)}% of {figures.booksRegistered} books
            registered.
          </p>
          <p className="muted">
            Estimated paper saved: {figures.paperKgSaved.toFixed(1)} kg, using a placeholder weight per book.
          </p>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Financial</h3>
          <p className="muted">
            Only purchases that a logged need prevented count here.
          </p>
          <div className="stat">{figures.purchasesAvoided}</div>
          <div className="muted">purchases avoided (request-linked)</div>
          <div className="form-row" style={{ marginTop: 12 }}>
            <label>
              Verified unit price{" "}
              <input
                type="number"
                min={0}
                step="0.01"
                placeholder="Enter a price"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                style={{ width: 140 }}
              />
            </label>
          </div>
          <p className="muted">
            Cost avoided:{" "}
            {money === null ? "enter a verified unit price to calculate" : money.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Capacity</h3>
        <p className="muted" style={{ marginTop: 0 }}>
          Teacher time and classroom capacity are not cash savings. They are reported as capacity
          preserved and are not added to the financial total above.
        </p>
        <p>Capacity preserved: not yet measured. It needs time-use data from a pilot school.</p>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Pilot measures</h3>
        <table className="ranking">
          <thead>
            <tr>
              <th>Measure</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {KPIS.map((k) => (
              <tr key={k.name}>
                <td>{k.name}</td>
                <td className="muted">{k.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">
          Before-and-after comparisons should use comparison schools, so improvements aren't credited
          to KIPA by default.
        </p>
      </div>
    </section>
  );
}
