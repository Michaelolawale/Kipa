import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";

const MODULES: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: "/priority", icon: "chart", title: "Priority Intelligence", text: "Regions ranked by educational need." },
  { href: "/schools", icon: "school", title: "Schools", text: "School directory and pseudonymous rosters." },
  { href: "/retention", icon: "heart", title: "Retention", text: "Explainable risk scores and interventions." },
  { href: "/textbooks", icon: "book", title: "Textbook Exchange", text: "QR-tracked inventory and transfers." },
  { href: "/impact", icon: "gauge", title: "Impact", text: "Books reused and purchases avoided." },
  { href: "/learning", icon: "leaf", title: "Sustainability Hub", text: "Lessons on reuse and responsible consumption." },
];

export default function DashboardPage() {
  return (
    <section>
      <div className="page-title">
        <div className="eyebrow">Overview</div>
        <h2>Where would you like to start?</h2>
        <p className="muted">Each module works on its own and shares data with the rest of the platform.</p>
      </div>
      <div className="module-grid">
        {MODULES.map((m) => (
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
