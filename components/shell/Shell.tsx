"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthGate";
import { Icon, type IconName } from "@/components/ui/Icon";
import { canView, NAV, pageForPath, ROLE_LABEL, type PageKey, type Role } from "@/lib/auth/roles";

const NAV_ICON: Record<PageKey, IconName> = {
  overview: "layers",
  priority: "chart",
  schools: "school",
  retention: "heart",
  textbooks: "book",
  impact: "gauge",
  learning: "leaf",
};

const PORTAL_TITLE: Record<Role, string> = {
  ministry: "Ministry Portal",
  school_admin: "School Portal",
  teacher: "Teacher Portal",
};

export function Shell({ children }: { children: ReactNode }) {
  const { profile, canSwitchPortal, hasDatabase, signOut, setDemoPortal } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const page = pageForPath(pathname);
  const allowed = canView(profile.role, page);
  const activeNav = NAV.find((n) => n.key === page);

  function switchRole(nextRole: Role) {
    setDemoPortal(nextRole);
    if (!canView(nextRole, page)) {
      router.push("/dashboard");
    }
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="KIPA home">
          <img
            src="/assets/aistudio/Kipa_Education_Growth_Logo_701cc687.png"
            alt="KIPA — Keep Students Learning. Build a Sustainable Future."
            width={90}
            height={60}
            referrerPolicy="no-referrer"
            className="brand-logo-sidebar"
          />
        </Link>

        <div>
          <div className="sidebar-group-label">{PORTAL_TITLE[profile.role]}</div>
          <nav aria-label="Primary navigation">
            {NAV.filter((item) => canView(profile.role, item.key)).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={item.key === page ? "active" : undefined}
              >
                <span className="nav-ic">
                  <Icon name={NAV_ICON[item.key]} size={18} />
                </span>
                <span>{item.key === "overview" ? PORTAL_TITLE[profile.role] : item.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        {canSwitchPortal && (
          <div className="portal-switcher">
            <div className="sidebar-group-label">Switch Portal View</div>
            <div className="segmented" role="group" aria-label="Portal role switcher">
              <button
                type="button"
                className={profile.role === "ministry" ? "active" : undefined}
                onClick={() => switchRole("ministry")}
              >
                Ministry
              </button>
              <button
                type="button"
                className={profile.role === "school_admin" ? "active" : undefined}
                onClick={() => switchRole("school_admin")}
              >
                School
              </button>
              <button
                type="button"
                className={profile.role === "teacher" ? "active" : undefined}
                onClick={() => switchRole("teacher")}
              >
                Teacher
              </button>
            </div>
          </div>
        )}

        <div className="userbar">
          <div className="userbar-row">
            <div className="avatar">{profile.name.charAt(0).toUpperCase()}</div>
            <div>
              <div className="who">{profile.name}</div>
              <div className="role-meta">
                {ROLE_LABEL[profile.role]}
                {profile.demo ? " · Demo" : ""}
              </div>
            </div>
          </div>
          {hasDatabase && (
            <button className="secondary sm" style={{ width: "100%" }} onClick={signOut}>
              {profile.demo ? "Sign in with account" : "Sign out"}
            </button>
          )}
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-crumb">
            <span>{PORTAL_TITLE[profile.role]}</span>
            <span aria-hidden="true">/</span>
            <strong>{activeNav ? activeNav.label : "Workspace"}</strong>
          </div>
          <div className="topbar-actions">
            <span className="small muted">
              {profile.demo ? "Demonstration dataset · Session storage" : "Database connected"}
            </span>
          </div>
        </header>

        <main className="main">
          {allowed ? (
            children
          ) : (
            <div className="card">
              <div className="kicker">Role boundary</div>
              <h2>Not available for your role</h2>
              <p className="muted">
                Your account ({ROLE_LABEL[profile.role]}) cannot open this page. Ask your administrator if you need access.
              </p>
              <button type="button" onClick={() => router.push("/dashboard")}>
                Go to {PORTAL_TITLE[profile.role]}
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
