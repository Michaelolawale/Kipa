"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/components/store/AppStore";
import { recommend, RESPONSES, type RankedRegion } from "@/lib/ministry/recommend";
import {
  approveTransfer, crossRegionMoves, decideRegion, deferTransfer, latestOutcome, type DecisionOutcome,
} from "@/lib/ministry/logic";

type Notice = { kind: "ok" | "err"; text: string } | null;

function Outcome({ outcome }: { outcome: DecisionOutcome | undefined }) {
  if (outcome === "approved") return <span className="badge ok">Approved</span>;
  if (outcome === "deferred") return <span className="badge warn">Deferred</span>;
  return <span className="badge">Awaiting decision</span>;
}

export default function MinistryHome({ rankings }: { rankings: RankedRegion[] }) {
  const { state, commit } = useApp();
  const [notice, setNotice] = useState<Notice>(null);

  const recs = useMemo(() => recommend(rankings, 5), [rankings]);
  const moves = useMemo(() => crossRegionMoves(state), [state]);
  const nameOf = (iso: string) => rankings.find((r) => r.iso === iso)?.country ?? iso;
  const now = () => new Date().toISOString();

  function attempt(action: () => void, okText: string) {
    try {
      action();
      setNotice({ kind: "ok", text: okText });
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong" });
    }
  }

  function onRegion(iso: string, country: string, response: keyof typeof RESPONSES, outcome: DecisionOutcome) {
    attempt(
      () => commit(decideRegion(state, { iso, response, outcome, at: now() })),
      outcome === "approved" ? `${country}: ${RESPONSES[response].label} approved.` : `${country} deferred.`,
    );
  }

  function onMove(key: string, outcome: DecisionOutcome) {
    const move = moves.find((m) => m.key === key);
    if (!move) return;
    attempt(
      () =>
        commit(
          outcome === "approved"
            ? approveTransfer(state, { match: move.match, at: now() })
            : deferTransfer(state, { match: move.match, at: now() }),
        ),
      outcome === "approved" ? `Move approved: ${move.title} to ${move.toSchool}.` : "Move deferred.",
    );
  }

  const log = [...state.decisions].reverse().slice(0, 8);

  return (
    <section>
      <div className="page-title">
        <div className="eyebrow">Ministry · Decisions</div>
        <h2>What needs a decision</h2>
        <p className="muted">
          Each proposal states the problem, the response, and what it solves. Nothing changes until you approve it.
        </p>
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <h4>Regions needing action</h4>
      <div className="decision-grid">
        {recs.map((rec) => {
          const outcome = latestOutcome(state.decisions, "region", rec.iso);
          return (
            <div key={rec.iso} className="card decision">
              <div className="decision-head">
                <div>
                  <div className="k">Rank {rec.rank}</div>
                  <h3>{rec.country}</h3>
                </div>
                <span className="score-pill">{rec.score}</span>
              </div>
              <div>
                <div className="k">Problem</div>
                <p>{rec.reason}</p>
              </div>
              <div>
                <div className="k">Proposed response</div>
                <p><strong>{rec.label}</strong></p>
              </div>
              <div>
                <div className="k">What it solves</div>
                <p>{rec.solves}</p>
              </div>
              <div className="decision-foot">
                <Outcome outcome={outcome} />
                {outcome !== "approved" && (
                  <div className="actions">
                    <button onClick={() => onRegion(rec.iso, rec.country, rec.response, "approved")}>Approve</button>
                    <button className="secondary" onClick={() => onRegion(rec.iso, rec.country, rec.response, "deferred")}>
                      Defer
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <h4>Textbook moves between regions</h4>
      {moves.length === 0 ? (
        <div className="card muted">No textbook moves between regions need a decision right now.</div>
      ) : (
        <div className="decision-grid">
          {moves.map((m) => (
            <div key={m.key} className="card decision">
              <div className="decision-head">
                <div>
                  <div className="k">Textbook move</div>
                  <h3>{m.title}</h3>
                </div>
                <span className="score-pill small">{m.grade ? `Grade ${m.grade}` : "Ungraded"}</span>
              </div>
              <div>
                <div className="k">Problem</div>
                <p>
                  {m.toSchool} ({m.toRegion}) has {m.remainingNeed} open need{m.remainingNeed === 1 ? "" : "s"} for this
                  book that it cannot meet locally.
                </p>
              </div>
              <div>
                <div className="k">Proposed response</div>
                <p>
                  Move a copy from {m.fromSchool} ({m.fromRegion}).
                </p>
              </div>
              <div>
                <div className="k">What it solves</div>
                <p>The need is met with a book already in circulation, so no new purchase is made for it.</p>
              </div>
              <div className="decision-foot">
                <Outcome outcome={m.latest} />
                <div className="actions">
                  <button onClick={() => onMove(m.key, "approved")}>Approve move</button>
                  <button className="secondary" onClick={() => onMove(m.key, "deferred")}>Defer</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h4>Decision log</h4>
      <div className="card">
        {log.length === 0 && <p className="muted">No decisions yet.</p>}
        <ul className="history">
          {log.map((d) => (
            <li key={d.id}>
              <span className="muted">{d.at.slice(0, 10)}</span> · {d.outcome} ·{" "}
              {d.kind === "region" && d.response
                ? `${nameOf(d.subject)}: ${RESPONSES[d.response as keyof typeof RESPONSES]?.label ?? d.response}`
                : `Textbook move ${d.subject}`}
            </li>
          ))}
        </ul>
        <p className="muted" style={{ marginBottom: 0 }}>
          Recommendations use visible rules on the priority ranking. They are proposals for ministry review.
        </p>
      </div>
    </section>
  );
}
