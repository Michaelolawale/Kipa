"use client";

import { useMemo, useState } from "react";
import { responseForDriver, RESPONSES } from "@/lib/ministry/recommend";

export interface PriorityCountry {
  rank: number;
  country: string;
  iso: string;
  PRI: number;
  driver: string;
  oos_total: number | null;
  oos_total_year: number | null;
  transition_loss: number | null;
  transition_loss_year: number | null;
  lays: number | null;
  lays_year: number | null;
}

interface PriorityViewProps {
  countries: PriorityCountry[];
  weights: { out_of_school: number; transition: number; learning: number };
  basis: string;
}

type SortKey = "rank" | "oos" | "transition" | "lays";

function fmt(n: number | null, digits = 0) {
  return n === null ? "–" : n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function pct(w: number) {
  return Math.round(w * 100);
}

export default function PriorityView({ countries, weights, basis }: PriorityViewProps) {
  const [query, setQuery] = useState("");
  const [driverFilter, setDriverFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortKey>("rank");
  const [selectedIso, setSelectedIso] = useState<string>(countries[0]?.iso ?? "");

  const drivers = useMemo(
    () => Array.from(new Set(countries.map((c) => c.driver))).sort(),
    [countries],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = countries.filter((c) => {
      if (q && !c.country.toLowerCase().includes(q) && !c.iso.toLowerCase().includes(q)) return false;
      if (driverFilter !== "all" && c.driver !== driverFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "oos") return (b.oos_total ?? -1) - (a.oos_total ?? -1);
      if (sortBy === "transition") return (b.transition_loss ?? -1) - (a.transition_loss ?? -1);
      if (sortBy === "lays") return (a.lays ?? 999) - (b.lays ?? 999);
      return a.rank - b.rank;
    });
  }, [countries, query, driverFilter, sortBy]);

  const selected = countries.find((c) => c.iso === selectedIso) ?? filtered[0] ?? null;
  const responseKey = selected ? responseForDriver(selected.driver) : null;
  const topCountry = countries[0];

  const oosCount = countries.filter((c) => c.driver.includes("out-of-school")).length;
  const transitionCount = countries.filter((c) => c.driver.includes("transition")).length;
  const learningCount = countries.filter((c) => c.driver.includes("learning")).length;

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">Priority Intelligence · Regional Engine</div>
          <h2>Where education support is needed most</h2>
          <p className="muted">
            {countries.length} countries ranked from 0 to 100 using {pct(weights.out_of_school)}% out-of-school burden (
            {basis}), {pct(weights.transition)}% transition loss proxy, and {pct(weights.learning)}% learning-adjusted
            years deficit.
          </p>
        </div>
      </div>

      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">Countries ranked</div>
          <div className="kpi-value">{countries.length}</div>
          <div className="kpi-sub">Historical source datasets</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Rank #1 priority</div>
          <div className="kpi-value">{topCountry ? topCountry.PRI.toFixed(1) : "—"}</div>
          <div className="kpi-sub">{topCountry?.country ?? ""}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Primary driver split</div>
          <div className="kpi-value">{oosCount} / {transitionCount}</div>
          <div className="kpi-sub">Out-of-school vs transition</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Learning-deficit led</div>
          <div className="kpi-value">{learningCount}</div>
          <div className="kpi-sub">Inverted LAYS primary driver</div>
        </div>
      </div>

      <div className="notice info">
        Weights ({pct(weights.out_of_school)} / {pct(weights.transition)} / {pct(weights.learning)}) are starting
        calibration values. Transition loss is the gap between primary and secondary net enrolment in the same year,
        not a cohort transition rate. Each cell shows the exact year of the indicator.
      </div>

      <div className="split-wide">
        <div className="card">
          <div className="card-header">
            <h3>Country priority ranking ({filtered.length})</h3>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <input
                placeholder="Search country or ISO…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ width: 170 }}
              />
              <select value={driverFilter} onChange={(e) => setDriverFilter(e.target.value)}>
                <option value="all">All drivers</option>
                {drivers.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)}>
                <option value="rank">Sort: PRI Rank</option>
                <option value="oos">Sort: Out-of-school</option>
                <option value="transition">Sort: Transition loss</option>
                <option value="lays">Sort: Lowest LAYS</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto", maxHeight: 560 }}>
            <table className="ranking">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Country</th>
                  <th>Priority score</th>
                  <th>Main driver</th>
                  <th className="num">Out-of-school</th>
                  <th className="num">Transition loss</th>
                  <th className="num">LAYS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.iso}
                    className={`row-click ${selected?.iso === c.iso ? "row-selected" : ""}`}
                    onClick={() => setSelectedIso(c.iso)}
                  >
                    <td className="mono">{c.rank}</td>
                    <td>
                      <strong>{c.country}</strong>
                      <span className="mono small muted" style={{ marginLeft: 6 }}>
                        {c.iso}
                      </span>
                    </td>
                    <td>
                      <div className="bar-cell">
                        <div className="bar-track">
                          <div
                            className={`bar ${c.PRI >= 70 ? "high" : c.PRI >= 45 ? "medium" : ""}`}
                            style={{ width: `${Math.min(100, c.PRI)}%` }}
                          />
                        </div>
                        <span>{c.PRI.toFixed(1)}</span>
                      </div>
                    </td>
                    <td>{c.driver}</td>
                    <td className="num">
                      {fmt(c.oos_total)}
                      {c.oos_total_year !== null && <span className="muted small"> ({c.oos_total_year})</span>}
                    </td>
                    <td className="num">
                      {fmt(c.transition_loss, 1)}
                      {c.transition_loss_year !== null && (
                        <span className="muted small"> ({c.transition_loss_year})</span>
                      )}
                    </td>
                    <td className="num">
                      {fmt(c.lays, 1)}
                      {c.lays_year !== null && <span className="muted small"> ({c.lays_year})</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          {selected && responseKey ? (
            <>
              <div className="score-hero">
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span>Rank {selected.rank} of {countries.length}</span>
                    <span aria-hidden="true">·</span>
                    <span className="mono">{selected.iso}</span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: 20 }}>{selected.country}</h3>
                </div>
                <div className="score-circle">{selected.PRI.toFixed(1)}</div>
              </div>

              <h4>Why this country scored {selected.PRI.toFixed(1)}</h4>
              <div style={{ marginBottom: 16 }}>
                <div className="factor-row">
                  <span className="small">Main driver</span>
                  <strong className="small">{selected.driver}</strong>
                </div>
                <div className="factor-row">
                  <span className="small">
                    Out-of-school volume ({selected.oos_total_year ?? "year unknown"})
                  </span>
                  <strong className="mono small">{fmt(selected.oos_total)}</strong>
                </div>
                <div className="factor-row">
                  <span className="small">
                    Transition loss proxy ({selected.transition_loss_year ?? "year unknown"})
                  </span>
                  <strong className="mono small">{fmt(selected.transition_loss, 1)}</strong>
                </div>
                <div className="factor-row">
                  <span className="small">
                    Learning-adjusted years ({selected.lays_year ?? "year unknown"})
                  </span>
                  <strong className="mono small">{fmt(selected.lays, 1)}</strong>
                </div>
              </div>

              <h4>Recommended policy focus</h4>
              <p style={{ fontWeight: 600, marginBottom: 6 }}>{RESPONSES[responseKey].label}</p>
              <p className="muted small" style={{ marginBottom: 0 }}>
                {RESPONSES[responseKey].solves}
              </p>
            </>
          ) : (
            <p className="muted">Select a country from the ranking table to inspect its indicator breakdown.</p>
          )}
        </div>
      </div>
    </section>
  );
}
