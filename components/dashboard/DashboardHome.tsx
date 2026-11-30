"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthGate";
import MinistryHome from "@/components/ministry/MinistryHome";
import { Icon, type IconName } from "@/components/ui/Icon";
import { canView, type PageKey } from "@/lib/auth/roles";
import type { RankedRegion } from "@/lib/ministry/recommend";

const MODULES: { key: PageKey; href: string; icon: IconName; title: string; text: string }[] = [
  { key: "priority", href: "/priority", icon: "chart", title: "Priority Intelligence", text: "Regions ranked by educational need." },
  { key: "schools", href: "/schools", icon: "school", title: "Schools", text: "School directory and pseudonymous rosters." },
  { key: "retention", href: "/retention", icon: "heart", title: "Retention", text: "Explainable risk indicators and interventions." },
  { key: "textbooks", href: "/textbooks", icon: "book", title: "Textbook Exchange", text: "QR-tracked inventory and transfers." },
  { key: "impact", href: "/impact", icon: "gauge", title: "Impact", text: "Books reused and purchases avoided." },
  { key: "learning", href: "/learning", icon: "leaf", title: "Sustainability Hub", text: "Lessons on reuse and responsible consumption." },
];

export default function DashboardHome({ rankings }: { rankings: RankedRegion[] }) {
  const { profile } = useAuth();

  if (profile.role === "ministry") return <MinistryHome rankings={rankings} />;

  const modules = MODULES.filter((m) => canView(profile.role, m.key));
  return (
    <section>
      <div className="page-title">
        <div className="eyebrow">Overview</div>
        <h2>Where would you like to start?</h2>
        <p className="muted">Each module works on its own and shares data with the rest of the platform.</p>
      </div>
      <div className="module-grid">
        {modules.map((m) => (
          <Link key={m.href} href={m.href} className="card module-link lift">
            <div className="icon-badge"><Icon name={m.icon} /></div>
            <h3>{m.title}</h3>
            <p className="muted">{m.text}</p>
            <span className="open-hint">Open →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
