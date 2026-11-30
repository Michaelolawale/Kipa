// Textbook Exchange business rules. Pure functions: no UI, no database.
// Every function returns a new state; nothing is mutated.
// Events are append-only, so circulation history is never overwritten.

export type Grade = "A" | "B" | "C" | "D";
export type BookStatus = "available" | "in_repair" | "retired";
export type EventType = "register" | "transfer" | "grade";

import type { School } from "../schools/logic";
export type { School };

export interface Textbook {
  id: string;
  qrCode: string;
  title: string;
  holderSchoolId: string;
  status: BookStatus;
  grade: Grade | null;
}

export interface CirculationEvent {
  id: string;
  type: EventType;
  bookId: string;
  fromSchoolId: string | null;
  toSchoolId: string | null;
  grade: Grade | null;
  requestId: string | null;
  at: string;
}

export interface Request {
  id: string;
  schoolId: string;
  title: string;
  quantity: number;
  fulfilled: number;
}

export interface ExchangeState {
  schools: School[];
  books: Textbook[];
  events: CirculationEvent[];
  requests: Request[];
}

export interface MatchSuggestion {
  requestId: string;
  bookId: string;
  qrCode: string;
  title: string;
  fromSchoolId: string;
  toSchoolId: string;
}

export interface Impact {
  booksRegistered: number;
  reuseTransfers: number;
  purchasesAvoided: number;
  paperKgSaved: number;
  circulationRate: number;
}

// ASSUMPTION: average paper per textbook. Not measured. Replace with a real
// figure before quoting any paper-saving number to judges.
export const PAPER_KG_PER_BOOK = 0.3;

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const nextId = (prefix: string, items: { id: string }[]) => `${prefix}${items.length + 1}`;

function requireSchool(state: ExchangeState, id: string): void {
  if (!state.schools.some((s) => s.id === id)) throw new Error("School not found");
}

function findBook(state: ExchangeState, bookId: string): Textbook {
  const book = state.books.find((b) => b.id === bookId);
  if (!book) throw new Error("Textbook not found");
  return book;
}

// Grade decides what happens next: A and B go back into stock, C goes to repair, D is retired.
export function statusForGrade(grade: Grade): BookStatus {
  if (grade === "D") return "retired";
  if (grade === "C") return "in_repair";
  return "available";
}

function makeEvent(state: ExchangeState, fields: Omit<CirculationEvent, "id">): CirculationEvent {
  return { id: nextId("E", state.events), ...fields };
}

export function registerBook(
  state: ExchangeState,
  input: { title: string; holderSchoolId: string; grade: Grade; at: string },
): ExchangeState {
  if (!input.title.trim()) throw new Error("Enter a textbook title");
  requireSchool(state, input.holderSchoolId);

  const book: Textbook = {
    id: nextId("B", state.books),
    qrCode: `KIPA-TB-${String(state.books.length + 1).padStart(4, "0")}`,
    title: input.title.trim(),
    holderSchoolId: input.holderSchoolId,
    status: statusForGrade(input.grade),
    grade: input.grade,
  };
  const event = makeEvent(state, {
    type: "register",
    bookId: book.id,
    fromSchoolId: null,
    toSchoolId: input.holderSchoolId,
    grade: input.grade,
    requestId: null,
    at: input.at,
  });
  return { ...state, books: [...state.books, book], events: [...state.events, event] };
}

export function gradeBook(
  state: ExchangeState,
  input: { bookId: string; grade: Grade; at: string },
): ExchangeState {
  const book = findBook(state, input.bookId);
  const event = makeEvent(state, {
    type: "grade",
    bookId: book.id,
    fromSchoolId: book.holderSchoolId,
    toSchoolId: book.holderSchoolId,
    grade: input.grade,
    requestId: null,
    at: input.at,
  });
  return {
    ...state,
    books: state.books.map((b) =>
      b.id === book.id ? { ...b, grade: input.grade, status: statusForGrade(input.grade) } : b,
    ),
    events: [...state.events, event],
  };
}

export function transferBook(
  state: ExchangeState,
  input: { bookId: string; toSchoolId: string; requestId: string | null; at: string },
): ExchangeState {
  const book = findBook(state, input.bookId);
  requireSchool(state, input.toSchoolId);

  if (book.status === "retired") throw new Error("Retired books cannot be transferred");
  if (book.status === "in_repair" || (book.grade !== "A" && book.grade !== "B")) {
    throw new Error("Only grade A or B books can be transferred");
  }
  if (book.holderSchoolId === input.toSchoolId) throw new Error("Book is already at that school");

  let requests = state.requests;
  if (input.requestId) {
    const req = state.requests.find((r) => r.id === input.requestId);
    if (!req) throw new Error("Request not found");
    if (req.schoolId !== input.toSchoolId || !sameTitle(req.title, book.title)) {
      throw new Error("This book does not match that request");
    }
    if (req.fulfilled >= req.quantity) throw new Error("Request is already fulfilled");
    requests = state.requests.map((r) => (r.id === req.id ? { ...r, fulfilled: r.fulfilled + 1 } : r));
  }

  const event = makeEvent(state, {
    type: "transfer",
    bookId: book.id,
    fromSchoolId: book.holderSchoolId,
    toSchoolId: input.toSchoolId,
    grade: null,
    requestId: input.requestId,
    at: input.at,
  });
  return {
    ...state,
    books: state.books.map((b) => (b.id === book.id ? { ...b, holderSchoolId: input.toSchoolId } : b)),
    events: [...state.events, event],
    requests,
  };
}

export function openRequest(
  state: ExchangeState,
  input: { schoolId: string; title: string; quantity: number },
): ExchangeState {
  requireSchool(state, input.schoolId);
  if (!input.title.trim()) throw new Error("Enter a textbook title");
  if (!Number.isInteger(input.quantity) || input.quantity < 1) throw new Error("Quantity must be at least 1");

  const request: Request = {
    id: nextId("R", state.requests),
    schoolId: input.schoolId,
    title: input.title.trim(),
    quantity: input.quantity,
    fulfilled: 0,
  };
  return { ...state, requests: [...state.requests, request] };
}

// Suggests transfers only. Nothing moves until someone applies a suggestion,
// so a person always makes the final decision.
export function suggestMatches(state: ExchangeState): MatchSuggestion[] {
  const used = new Set<string>();
  const out: MatchSuggestion[] = [];

  for (const req of state.requests) {
    let remaining = req.quantity - req.fulfilled;
    for (const book of state.books) {
      if (remaining <= 0) break;
      if (used.has(book.id)) continue;
      if (book.status !== "available") continue;
      if (book.grade !== "A" && book.grade !== "B") continue;
      if (book.holderSchoolId === req.schoolId) continue;
      if (!sameTitle(book.title, req.title)) continue;

      used.add(book.id);
      remaining -= 1;
      out.push({
        requestId: req.id,
        bookId: book.id,
        qrCode: book.qrCode,
        title: book.title,
        fromSchoolId: book.holderSchoolId,
        toSchoolId: req.schoolId,
      });
    }
  }
  return out;
}

export function impact(state: ExchangeState): Impact {
  const transfers = state.events.filter((e) => e.type === "transfer");
  // A purchase is only counted as avoided when the transfer met a logged request.
  const purchasesAvoided = transfers.filter((e) => e.requestId !== null).length;
  return {
    booksRegistered: state.books.length,
    reuseTransfers: transfers.length,
    purchasesAvoided,
    paperKgSaved: purchasesAvoided * PAPER_KG_PER_BOOK,
    circulationRate: state.books.length ? transfers.length / state.books.length : 0,
  };
}

export function historyFor(state: ExchangeState, bookId: string): CirculationEvent[] {
  return state.events.filter((e) => e.bookId === bookId);
}

// Financial value only. Returns null until a verified unit price is supplied,
// so the UI never shows a cost saving built on an invented price.
export function costAvoided(purchasesAvoided: number, unitPrice: number | null): number | null {
  if (unitPrice === null || !Number.isFinite(unitPrice) || unitPrice < 0) return null;
  return purchasesAvoided * unitPrice;
}
