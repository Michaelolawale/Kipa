"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthGate";
import { Icon, type IconName } from "@/components/ui/Icon";
import { canView, NAV, pageForPath, ROLE_LABEL, type PageKey } from "@/lib/auth/roles";

const NAV_ICON: Record<PageKey, IconName> = {
  overview: "layers",
  priority: "chart",
  schools: "school",
  retention: "heart",
  textbooks: "book",
  impact: "gauge",
  learning: "leaf",
};

export function Shell({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const pathname = usePathname();
  const page = pageForPath(pathname);
  const allowed = canView(profile.role, page);

  return (
    <div className="layout">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-mark-sm">K</span>KIPA
        </Link>
        <nav>
          {NAV.filter((item) => canView(profile.role, item.key)).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={item.key === page ? "active" : undefined}
            >
              <span className="nav-ic"><Icon name={NAV_ICON[item.key]} size={18} /></span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="userbar">
          <div className="avatar">{profile.name.charAt(0).toUpperCase()}</div>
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
