import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppState } from "../store/state";
import { planWrites } from "./plan";
import { COLLECTIONS, WRITE_ORDER, fromRow, toRow, toSnake } from "./tables";

function isMissingDecisionsTable(err: { code?: string; message?: string }): boolean {
  const msg = (err.message ?? "").toLowerCase();
  return (
    err.code === "PGRST205" ||
    err.code === "42P01" ||
    msg.includes("ministry_decisions") ||
    msg.includes("schema cache") ||
    msg.includes("does not exist")
  );
}

export async function loadAll(db: SupabaseClient): Promise<AppState> {
  const out: Record<string, unknown[]> = {};
  for (const name of WRITE_ORDER) {
    const { data, error } = await db
      .from(COLLECTIONS[name].table)
      .select("*")
      .order("created_at", { ascending: true });
    if (error) {
      // Allow the app to boot against databases where optional migration 003 hasn't been run yet,
      // or when a non-ministry role queries ministry_decisions.
      if (name === "decisions" && (isMissingDecisionsTable(error) || error.code === "42501")) {
        console.warn(`[KIPA] Skipping ${name} load (${error.message})`);
        out[name] = [];
        continue;
      }
      throw new Error(`${name}: ${error.message}`);
    }
    out[name] = (data ?? []).map((r) => fromRow(r as Record<string, unknown>));
  }
  return out as unknown as AppState;
}

export async function persistChanges(db: SupabaseClient, prev: AppState, next: AppState): Promise<void> {
  for (const plan of planWrites(prev, next)) {
    if (plan.inserts.length) {
      const { error } = await db.from(plan.table).insert(plan.inserts.map((r) => toRow(r)));
      if (error) {
        if (plan.name === "decisions" && isMissingDecisionsTable(error)) {
          console.warn(`[KIPA] ministry_decisions table missing; decision kept for session only (${error.message})`);
          continue;
        }
        throw new Error(`${plan.name}: ${error.message}`);
      }
    }
    for (const row of plan.updates) {
      const { [plan.key]: id, ...rest } = row;
      const { error } = await db
        .from(plan.table)
        .update(toRow(rest))
        .eq(toSnake(plan.key), String(id));
      if (error) throw new Error(`${plan.name}: ${error.message}`);
    }
  }
}
