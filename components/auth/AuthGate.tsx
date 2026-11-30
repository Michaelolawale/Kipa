"use client";

import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getClient } from "@/lib/db/client";
import type { Role } from "@/lib/auth/roles";
import { LoginView } from "./LoginView";

export interface Profile {
  name: string;
  role: Role;
  schoolId: string | null;
  demo: boolean;
}

interface AuthValue {
  profile: Profile;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthGate({ children }: { children: ReactNode }) {
  const db = useMemo(() => getClient(), []);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<"loading" | "signed_out" | "no_profile" | "ready">("loading");

  useEffect(() => {
    // Without a database there is nothing to protect, so the demo runs as ministry.
    if (!db) {
      setProfile({ name: "Demo user", role: "ministry", schoolId: null, demo: true });
      setStatus("ready");
      return;
    }
    let active = true;

    async function resolve(session: Session | null) {
      if (!active) return;
      if (!session) {
        setProfile(null);
        setStatus("signed_out");
        return;
      }
      const { data, error } = await db!
        .from("profiles")
        .select("full_name, role, school_id")
        .eq("id", session.user.id)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        setProfile(null);
        setStatus("no_profile");
        return;
      }
      setProfile({
        name: data.full_name as string,
        role: data.role as Role,
        schoolId: (data.school_id as string | null) ?? null,
        demo: false,
      });
      setStatus("ready");
    }

    db.auth.getSession().then(({ data }) => resolve(data.session));
    const { data: sub } = db.auth.onAuthStateChange((_event, session) => {
      resolve(session);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [db]);

  if (status === "loading") return <p className="muted">Loading…</p>;

  if (status === "signed_out" && db) return <LoginView db={db} />;

  if (status === "no_profile") {
    return (
      <div className="login">
        <div className="card login-card">
          <h2>No role assigned</h2>
          <p className="muted">
            Your account exists, but it has no KIPA role yet. Ask your administrator to add your profile.
          </p>
          <button className="secondary" onClick={() => db?.auth.signOut()}>Sign out</button>
        </div>
      </div>
    );
  }

  if (!profile) return null;
  const value: AuthValue = { profile, signOut: () => { db?.auth.signOut(); } };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthGate");
  return value;
}
