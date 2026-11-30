"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getClient } from "@/lib/db/client";
import type { Role } from "@/lib/auth/roles";
import { LoginView } from "./LoginView";

export interface Profile {
  name: string;
  role: Role;
  baseRole: Role;
  schoolId: string | null;
  demo: boolean;
}

interface AuthValue {
  profile: Profile;
  canSwitchPortal: boolean;
  hasDatabase: boolean;
  signOut: () => void;
  setDemoPortal: (role: Role, schoolId?: string | null) => void;
}

const DEMO_NAMES: Record<Role, string> = {
  ministry: "Ministry Planner",
  school_admin: "School Administrator",
  teacher: "Classroom Teacher",
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthGate({ children }: { children: ReactNode }) {
  const db = useMemo(() => getClient(), []);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<"loading" | "signed_out" | "no_profile" | "ready">("loading");

  useEffect(() => {
    if (!db) {
      setProfile({
        name: DEMO_NAMES.ministry,
        role: "ministry",
        baseRole: "ministry",
        schoolId: null,
        demo: true,
      });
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
      const role = data.role as Role;
      setProfile({
        name: data.full_name as string,
        role,
        baseRole: role,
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

  const enterDemoPortal = useCallback((role: Role, schoolId?: string | null) => {
    setProfile({
      name: DEMO_NAMES[role],
      role,
      baseRole: role,
      schoolId: role === "school_admin" ? (schoolId ?? "S1") : schoolId ?? null,
      demo: true,
    });
    setStatus("ready");
  }, []);

  const setDemoPortal = useCallback((role: Role, schoolId?: string | null) => {
    setProfile((prev) => {
      if (!prev) return prev;
      // Only demo sessions and authenticated Ministry accounts can switch portal views.
      if (!prev.demo && prev.baseRole !== "ministry") return prev;

      const nextSchoolId =
        role === "school_admin"
          ? schoolId !== undefined
            ? schoolId
            : prev.schoolId ?? "S1"
          : role === "teacher"
            ? schoolId !== undefined
              ? schoolId
              : null
            : null;

      return {
        ...prev,
        name: prev.demo ? DEMO_NAMES[role] : prev.name,
        role,
        schoolId: nextSchoolId,
      };
    });
  }, []);

  const signOut = useCallback(() => {
    if (profile?.demo && db) {
      setProfile(null);
      setStatus("signed_out");
      return;
    }
    db?.auth.signOut();
  }, [db, profile?.demo]);

  if (status === "loading") {
    return (
      <div className="login">
        <p className="muted">Loading KIPA workspace…</p>
      </div>
    );
  }

  if (status === "signed_out" && db) {
    return <LoginView db={db} onEnterDemo={enterDemoPortal} />;
  }

  if (status === "no_profile") {
    return (
      <div className="login">
        <div className="login-card">
          <div className="kicker">Access notice</div>
          <h2>No role assigned</h2>
          <p className="muted">
            Your account exists, but it has no KIPA role yet. Ask your administrator to add your profile.
          </p>
          <button className="secondary" onClick={() => db?.auth.signOut()}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;
  const canSwitchPortal = profile.demo || profile.baseRole === "ministry";
  const value: AuthValue = {
    profile,
    canSwitchPortal,
    hasDatabase: Boolean(db),
    signOut,
    setDemoPortal,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthGate");
  return value;
}
