import ranking from "@/public/data/pri_ranking.json";

type Country = {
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
};

const countries = ranking.countries as Country[];

function fmt(n: number | null, digits = 0) {
  return n === null ? "–" : n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function pct(w: number) {
  return Math.round(w * 100);
}

export default function PriorityPage() {
  return (
    <section>
      <div className="page-title">
        <div className="eyebrow">Priority Intelligence</div>
        <h2>Where education support is needed most</h2>
        <p className="muted">
          Countries ranked by a score from 0 to 100. Higher means support is needed sooner.
        </p>
      </div>

      <div className="card">
        <p style={{ marginTop: 0 }}>
          <strong>Index:</strong> {pct(ranking.weights.out_of_school)}% out-of-school burden ({ranking.basis}) +{" "}
          {pct(ranking.weights.transition)}% transition loss + {pct(ranking.weights.learning)}% learning deficit
          (inverted learning-adjusted years).
        </p>
        <p className="muted">
          Transition loss is the gap between primary and secondary net enrolment in the same country and year. It is a
          proxy, not a cohort transition rate. Weights are starting values, not validated. Each value shows the year
          it comes from, and years differ between indicators.
        </p>
      </div>

      <div className="card" style={{ overflowX: "auto" }}>
        <table className="ranking">
          <thead>
            <tr>
              <th>#</th>
              <th>Country</th>
              <th>Priority score</th>
              <th>Main driver</th>
              <th>Out-of-school</th>
              <th>Transition loss</th>
              <th>Learning-adjusted years</th>
            </tr>
          </thead>
          <tbody>
            {countries.map((c) => (
              <tr key={c.iso}>
                <td>{c.rank}</td>
                <td>{c.country}</td>
                <td>
                  <div className="bar-cell">
                    <div className="bar" style={{ width: `${c.PRI}%` }} />
                    <span>{c.PRI.toFixed(1)}</span>
                  </div>
                </td>
                <td>{c.driver}</td>
                <td>
                  {fmt(c.oos_total)}
                  {c.oos_total_year !== null && <span className="muted"> ({c.oos_total_year})</span>}
                </td>
                <td>
                  {fmt(c.transition_loss, 1)}
                  {c.transition_loss_year !== null && <span className="muted"> ({c.transition_loss_year})</span>}
                </td>
                <td>
                  {fmt(c.lays, 1)}
                  {c.lays_year !== null && <span className="muted"> ({c.lays_year})</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
