"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/store/AppStore";
import { useAuth } from "@/components/auth/AuthGate";
import { recommend, RESPONSES, type RankedRegion } from "@/lib/ministry/recommend";
import {
  approveTransfer,
  crossRegionMoves,
  decideRegion,
  deferTransfer,
  latestOutcome,
  type DecisionOutcome,
} from "@/lib/ministry/logic";

type Notice = { kind: "ok" | "err"; text: string } | null;

function Outcome({ outcome }: { outcome: DecisionOutcome | undefined }) {
  if (outcome === "approved") return <span className="status-tag ok">Approved</span>;
  if (outcome === "deferred") return <span className="status-tag warn">Deferred</span>;
  return <span className="status-tag neutral">Awaiting decision</span>;
}

export default function MinistryHome({ rankings }: { rankings: RankedRegion[] }) {
  const { state, commit } = useApp();
  const { canSwitchPortal, setDemoPortal } = useAuth();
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
  const topRegion = rankings[0];
  const reusableBooks = state.books.filter((b) => b.status === "available").length;

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="kicker">Ministry Command &amp; Resource Allocation</div>
          <h2>What needs a decision</h2>
          <p className="muted">
            Proposals combine Priority Risk Index data with cross-school textbook inventory. Nothing changes until you
            approve it.
          </p>
        </div>

        {canSwitchPortal && (
          <div className="actions">
            <button type="button" className="secondary sm" onClick={() => setDemoPortal("school_admin", "S1")}>
              Preview School Portal
            </button>
            <button type="button" className="secondary sm" onClick={() => setDemoPortal("teacher")}>
              Preview Teacher Portal
            </button>
          </div>
        )}
      </div>

      {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}

      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">Highest priority country</div>
          <div className="kpi-value">{topRegion ? topRegion.PRI.toFixed(1) : "—"}</div>
          <div className="kpi-sub">{topRegion ? `${topRegion.country} · Rank 1` : ""}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Cross-region transfers</div>
          <div className="kpi-value">{moves.length}</div>
          <div className="kpi-sub">Needs ministry sign-off</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Network schools</div>
          <div className="kpi-value">{state.schools.length}</div>
          <div className="kpi-sub">{state.students.length} demo students</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Reusable books ready</div>
          <div className="kpi-value">{reusableBooks}</div>
          <div className="kpi-sub">{state.decisions.length} decisions logged</div>
        </div>
      </div>

      <div className="card-header">
        <h3>Priority regions needing action</h3>
        <Link href="/priority" className="small" style={{ textDecoration: "none", fontWeight: 600 }}>
          View all {rankings.length} countries →
        </Link>
      </div>

      <div className="decision-grid">
        {recs.map((rec) => {
          const outcome = latestOutcome(state.decisions, "region", rec.iso);
          return (
            <div key={rec.iso} className="card decision" style={{ marginBottom: 0 }}>
              <div className="decision-head">
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span>Rank {rec.rank}</span>
                    <span aria-hidden="true">·</span>
                    <span className="mono">{rec.iso}</span>
                  </div>
                  <h3>{rec.country}</h3>
                </div>
                <span className="score-circle">{rec.score}</span>
              </div>

              <div>
                <div className="decision-meta-label">Evidence &amp; driver</div>
                <p style={{ margin: 0 }}>{rec.reason}</p>
              </div>
              <div>
                <div className="decision-meta-label">Proposed response</div>
                <p style={{ margin: 0, fontWeight: 600 }}>{rec.label}</p>
              </div>
              <div>
                <div className="decision-meta-label">Expected outcome</div>
                <p className="muted" style={{ margin: 0 }}>{rec.solves}</p>
              </div>

              <div className="decision-foot">
                <Outcome outcome={outcome} />
                {outcome !== "approved" && (
                  <div className="actions">
                    <button type="button" className="sm" onClick={() => onRegion(rec.iso, rec.country, rec.response, "approved")}>
                      Approve
                    </button>
                    <button
                      type="button"
                      className="secondary sm"
                      onClick={() => onRegion(rec.iso, rec.country, rec.response, "deferred")}
                    >
                      Defer
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <h3 style={{ marginTop: 28, marginBottom: 12 }}>Cross-region textbook moves</h3>
      {moves.length === 0 ? (
        <div className="card muted">No textbook moves between regions need a decision right now.</div>
      ) : (
        <div className="decision-grid">
          {moves.map((m) => (
            <div key={m.key} className="card decision" style={{ marginBottom: 0 }}>
              <div className="decision-head">
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span>Textbook transfer</span>
                    <span aria-hidden="true">·</span>
                    <span>{m.grade ? `Grade ${m.grade}` : "Ungraded"}</span>
                  </div>
                  <h3>{m.title}</h3>
                </div>
                <span className="status-tag neutral">{m.remainingNeed} needed</span>
              </div>
              <div>
                <div className="decision-meta-label">Shortage</div>
                <p style={{ margin: 0 }}>
                  {m.toSchool} ({m.toRegion}) has {m.remainingNeed} open need{m.remainingNeed === 1 ? "" : "s"} not
                  met locally.
                </p>
              </div>
              <div>
                <div className="decision-meta-label">Matched surplus</div>
                <p style={{ margin: 0 }}>
                  Move a reusable copy from {m.fromSchool} ({m.fromRegion}).
                </p>
              </div>
              <div className="decision-foot">
                <Outcome outcome={m.latest} />
                <div className="actions">
                  <button type="button" className="emerald sm" onClick={() => onMove(m.key, "approved")}>
                    Approve move
                  </button>
                  <button type="button" className="secondary sm" onClick={() => onMove(m.key, "deferred")}>
                    Defer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3>Decision audit log</h3>
          <span className="small muted">Latest {log.length} entries</span>
        </div>
        {log.length === 0 ? (
          <p className="muted" style={{ marginBottom: 0 }}>No decisions recorded yet in this session.</p>
        ) : (
          <ul className="clean-list">
            {log.map((d) => (
              <li key={d.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                <div>
                  <span className="mono small muted" style={{ marginRight: 10 }}>{d.at.slice(0, 10)}</span>
                  <span>
                    {d.kind === "region" && d.response
                      ? `${nameOf(d.subject)}: ${RESPONSES[d.response as keyof typeof RESPONSES]?.label ?? d.response}`
                      : `Textbook move ${d.subject}`}
                  </span>
                </div>
                <Outcome outcome={d.outcome} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
