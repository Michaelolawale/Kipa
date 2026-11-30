// Ministry decisions: approving or deferring regional responses and
// textbook moves between regions. Decisions are appended, never edited.
import type { AppState } from "../store/state";
import { transferBook, type Grade, type MatchSuggestion } from "../textbooks/logic";
import type { ResponseKey } from "./recommend";

export type DecisionOutcome = "approved" | "deferred";

export interface Decision {
  id: string;
  kind: "region" | "transfer";
  subject: string;          // ISO code for regions, "requestId:bookId" for transfers
  outcome: DecisionOutcome;
  response: string | null;  // ResponseKey for regions
  note: string | null;
  at: string;
}

export interface MoveProposal {
  key: string;
  match: MatchSuggestion;
  title: string;
  grade: Grade | null;
  fromSchool: string;
  toSchool: string;
  fromRegion: string;
  toRegion: string;
  remainingNeed: number;
  latest: DecisionOutcome | undefined;
}

export function latestOutcome(
  decisions: Decision[],
  kind: Decision["kind"],
  subject: string,
): DecisionOutcome | undefined {
  for (let i = decisions.length - 1; i >= 0; i--) {
    const d = decisions[i];
    if (d.kind === kind && d.subject === subject) return d.outcome;
  }
  return undefined;
}

function appendDecision(state: AppState, fields: Omit<Decision, "id">): Decision[] {
  return [...state.decisions, { id: `D${state.decisions.length + 1}`, ...fields }];
}

export function decideRegion(
  state: AppState,
  input: { iso: string; response: ResponseKey; outcome: DecisionOutcome; at: string },
): AppState {
  if (!input.iso) throw new Error("Choose a region");
  return {
    ...state,
    decisions: appendDecision(state, {
      kind: "region",
      subject: input.iso,
      outcome: input.outcome,
      response: input.response,
      note: null,
      at: input.at,
    }),
  };
}

function regionOf(state: AppState, schoolId: string): string {
  return state.schools.find((s) => s.id === schoolId)?.region ?? "Unknown region";
}

function nameOf(state: AppState, schoolId: string): string {
  return state.schools.find((s) => s.id === schoolId)?.name ?? schoolId;
}

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// A request is first met from copies in the same region. Only the shortfall
// the region cannot cover reaches the ministry, as a proposal to move a copy
// from another region. Local supply is never double-counted.
export function crossRegionMoves(state: AppState): MoveProposal[] {
  const proposals: MoveProposal[] = [];
  const allocated = new Set<string>();

  for (const req of state.requests) {
    const open = req.quantity - req.fulfilled;
    if (open <= 0) continue;
    const reqRegion = regionOf(state, req.schoolId);
    const candidates = state.books.filter(
      (b) =>
        sameTitle(b.title, req.title) &&
        b.status === "available" &&
        (b.grade === "A" || b.grade === "B") &&
        b.holderSchoolId !== req.schoolId &&
        !allocated.has(b.id),
    );

    const local = candidates.filter((b) => regionOf(state, b.holderSchoolId) === reqRegion);
    const localUsed = Math.min(local.length, open);
    for (const b of local.slice(0, localUsed)) allocated.add(b.id);

    let shortfall = open - localUsed;
    const remote = candidates.filter((b) => regionOf(state, b.holderSchoolId) !== reqRegion);
    for (const book of remote) {
      if (shortfall <= 0) break;
      allocated.add(book.id);
      shortfall -= 1;
      const key = `${req.id}:${book.id}`;
      const match: MatchSuggestion = {
        requestId: req.id,
        bookId: book.id,
        qrCode: book.qrCode,
        title: book.title,
        fromSchoolId: book.holderSchoolId,
        toSchoolId: req.schoolId,
      };
      proposals.push({
        key,
        match,
        title: book.title,
        grade: book.grade,
        fromSchool: nameOf(state, book.holderSchoolId),
        toSchool: nameOf(state, req.schoolId),
        fromRegion: regionOf(state, book.holderSchoolId),
        toRegion: reqRegion,
        remainingNeed: open,
        latest: latestOutcome(state.decisions, "transfer", key),
      });
    }
  }
  return proposals;
}

export function approveTransfer(state: AppState, input: { match: MatchSuggestion; at: string }): AppState {
  const moved = transferBook(state, {
    bookId: input.match.bookId,
    toSchoolId: input.match.toSchoolId,
    requestId: input.match.requestId,
    at: input.at,
  });
  return {
    ...state,
    ...moved,
    decisions: appendDecision(state, {
      kind: "transfer",
      subject: `${input.match.requestId}:${input.match.bookId}`,
      outcome: "approved",
      response: null,
      note: null,
      at: input.at,
    }),
  };
}

export function deferTransfer(state: AppState, input: { match: MatchSuggestion; at: string }): AppState {
  return {
    ...state,
    decisions: appendDecision(state, {
      kind: "transfer",
      subject: `${input.match.requestId}:${input.match.bookId}`,
      outcome: "deferred",
      response: null,
      note: null,
      at: input.at,
    }),
  };
}
