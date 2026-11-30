import ranking from "@/public/data/pri_ranking.json";

type Country = {
  rank: number;
  country: string;
  iso: string;
  PRI: number;
  driver: string;
  oos_total: number | null;
  oos_total_year: number | null;
  lays: number | null;
  lays_year: number | null;
  O: number;
  L: number;
};

const countries = ranking.countries as Country[];

function fmt(n: number | null, digits = 0) {
  return n === null ? "–" : n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export default function PriorityPage() {
  return (
    <section>
      <h2>Priority Intelligence</h2>

      <div className="card">
        <p>
          Countries ranked by education priority. Higher scores mean intervention is needed sooner.
        </p>
        <p className="muted">
          Index: {Math.round(ranking.weights.out_of_school * 100)}% out-of-school burden (
          {ranking.basis}) + {Math.round(ranking.weights.learning_deficit * 100)}% learning deficit
          (inverted learning-adjusted years). The primary-to-secondary term is not included because
          no dataset measures it. Weights are starting values, not validated.
        </p>
        <p className="muted">
          Years differ between indicators. Each value shows the year it comes from.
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
                  {c.oos_total_year !== null && (
                    <span className="muted"> ({c.oos_total_year})</span>
                  )}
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
