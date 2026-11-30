"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthGate";
import { canView, NAV, pageForPath, ROLE_LABEL } from "@/lib/auth/roles";

export function Shell({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const pathname = usePathname();
  const page = pageForPath(pathname);
  const allowed = canView(profile.role, page);

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">KIPA</div>
        <nav>
          {NAV.filter((item) => canView(profile.role, item.key)).map((item) => (
            <Link key={item.href} href={item.href} className={item.key === page ? "active" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="userbar">
          <div className="who">{profile.name}</div>
          <div className="small">
            {ROLE_LABEL[profile.role]}
            {profile.demo ? " · demo" : ""}
          </div>
          {!profile.demo && (
            <button className="secondary" onClick={signOut}>Sign out</button>
          )}
        </div>
      </aside>
      <main className="main">
        {allowed ? (
          children
        ) : (
          <div className="card">
            <h2>Not available for your role</h2>
            <p className="muted">
              Your account ({ROLE_LABEL[profile.role]}) cannot open this page. Ask your administrator if you need access.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
