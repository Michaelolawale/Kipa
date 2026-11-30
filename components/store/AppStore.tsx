"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useAuth } from "@/components/auth/AuthGate";
import { getClient } from "@/lib/db/client";
import { loadAll, persistChanges } from "@/lib/db/persist";
import { emptyAppState, isEmpty, seedAppState, type AppState } from "@/lib/store/state";

interface StoreValue {
  state: AppState;
  commit: (patch: Partial<AppState>) => void;
  mode: "database" | "demo";
}

const StoreContext = createContext<StoreValue | null>(null);

function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) return String((err as { message: unknown }).message);
  return String(err);
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const db = useMemo<SupabaseClient | null>(() => getClient(), []);
  const [state, setState] = useState<AppState | null>(null);
  const [mode, setMode] = useState<"database" | "demo">("demo");
  const [error, setError] = useState<string | null>(null);
  const latest = useRef<AppState | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!db || profile.demo) {
        latest.current = seedAppState;
        setState(seedAppState);
        setMode("demo");
        setError(null);
        return;
      }
      try {
        setError(null);
        let loaded = await loadAll(db);
        if (isEmpty(loaded)) {
          if (profile.baseRole !== "ministry") {
            latest.current = emptyAppState;
            setState(emptyAppState);
            setMode("database");
            setError("The database is empty. A ministry administrator needs to sign in once to load the demo data.");
            return;
          }
          await persistChanges(db, emptyAppState, seedAppState);
          loaded = await loadAll(db);
        }
        if (!active) return;
        latest.current = loaded;
        setState(loaded);
        setMode("database");
      } catch (err) {
        if (!active) return;
        setError(`Could not load data, so this session is using demo data. ${messageOf(err)}`);
        latest.current = seedAppState;
        setState(seedAppState);
        setMode("demo");
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [db, profile.demo, profile.baseRole]);

  const commit = useCallback(
    (patch: Partial<AppState>) => {
      const prev = latest.current;
      if (!prev) return;
      const next: AppState = { ...prev, ...patch };
      latest.current = next;
      setState(next);
      if (db && !profile.demo) {
        persistChanges(db, prev, next).catch((err) =>
          setError(`Change not saved: ${messageOf(err)}. Reload before continuing.`),
        );
      }
    },
    [db, profile.demo],
  );

  if (!state) {
    return (
      <div className="login">
        <p className="muted">Loading platform records…</p>
      </div>
    );
  }

  return (
    <StoreContext.Provider value={{ state, commit, mode }}>
      {error && <div className="notice err" style={{ margin: "16px 36px 0" }}>{error}</div>}
      {children}
    </StoreContext.Provider>
  );
}

export function useApp(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useApp must be used inside AppStoreProvider");
  return value;
}
