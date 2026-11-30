// Works out which rows to insert and update between two states.
// Pure: no database calls, so it can be tested without a connection.
import type { AppState } from "../store/state";
import { COLLECTIONS, WRITE_ORDER, type CollectionName } from "./tables";

export type Row = Record<string, unknown>;

export interface CollectionPlan {
  name: CollectionName;
  table: string;
  key: string;
  inserts: Row[];
  updates: Row[];
}

const rowsOf = (s: AppState, name: CollectionName): Row[] => s[name] as unknown as Row[];

export function planWrites(prev: AppState, next: AppState): CollectionPlan[] {
  return WRITE_ORDER.map((name) => {
    const spec = COLLECTIONS[name];
    const before = new Map<unknown, Row>();
    for (const r of rowsOf(prev, name)) before.set(r[spec.key], r);

    const after = rowsOf(next, name);
    const afterKeys = new Set(after.map((r) => r[spec.key]));
    const removed = rowsOf(prev, name).filter((r) => !afterKeys.has(r[spec.key]));
    if (removed.length) {
      throw new Error(`${name}: removing rows is not supported (${removed.length} removed)`);
    }

    const inserts: Row[] = [];
    const updates: Row[] = [];
    for (const row of after) {
      const old = before.get(row[spec.key]);
      if (!old) inserts.push(row);
      else if (JSON.stringify(old) !== JSON.stringify(row)) updates.push(row);
    }
    if (spec.appendOnly && updates.length) {
      throw new Error(`${name} is append-only, but ${updates.length} existing record(s) changed`);
    }
    return { name, table: spec.table, key: spec.key, inserts, updates };
  });
}
