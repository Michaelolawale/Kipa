"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Role } from "@/lib/auth/roles";

interface LoginViewProps {
  db: SupabaseClient;
  onEnterDemo?: (role: Role) => void;
}

export function LoginView({ db, onEnterDemo }: LoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    // Same message for every failure, so the form does not reveal which accounts exist.
    if (error) setError("Email or password is incorrect.");
  }

  return (
    <div className="login">
      <div className="login-card">
        <img
          src="/assets/aistudio/Kipa_Education_Growth_Logo_701cc687.png"
          alt="KIPA — Keep Students Learning. Build a Sustainable Future."
          width={108}
          height={72}
          referrerPolicy="no-referrer"
          style={{ height: 72, width: "auto", display: "block", objectFit: "contain", marginBottom: 14 }}
        />
        <h2>Sign in to your portal</h2>
        <p className="muted" style={{ marginBottom: 20 }}>
          Sign in with your Ministry, School Administrator, or Teacher account provisioned in Supabase.
        </p>
        <form onSubmit={onSubmit} className="stack">
          <div className="field">
            <label htmlFor="login-email">Work email</label>
            <input
              id="login-email"
              type="email"
              placeholder="name@education.org"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              placeholder="Enter password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <div className="notice err" style={{ marginBottom: 0 }}>
              {error}
            </div>
          )}
          <button type="submit" disabled={busy} style={{ width: "100%", marginTop: 4 }}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        {onEnterDemo && (
          <>
            <hr className="divider" />
            <div className="small muted" style={{ marginBottom: 10 }}>
              Or explore a portal directly with demonstration records:
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
              <button type="button" className="secondary sm" onClick={() => onEnterDemo("ministry")}>
                Ministry
              </button>
              <button type="button" className="secondary sm" onClick={() => onEnterDemo("school_admin")}>
                School
              </button>
              <button type="button" className="secondary sm" onClick={() => onEnterDemo("teacher")}>
                Teacher
              </button>
            </div>
          </>
        )}

        <hr className="divider" />
        <Link href="/" className="small" style={{ textDecoration: "none" }}>
          ← Return to KIPA overview
        </Link>
      </div>
    </div>
  );
}
