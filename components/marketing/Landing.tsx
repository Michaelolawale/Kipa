import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";

const STATS = [
  { value: "155", label: "countries ranked by priority" },
  { value: "4", label: "source datasets combined" },
  { value: "6", label: "connected modules" },
  { value: "3", label: "roles with separate access" },
];

const PILLARS: { icon: IconName; title: string; text: string; tag: string }[] = [
  {
    icon: "chart",
    title: "Intelligence",
    text: "Rank regions by educational need, and flag students who may need support early.",
    tag: "Priority Intelligence · Retention",
  },
  {
    icon: "cycle",
    title: "Circulation",
    text: "Track, grade and redistribute textbooks between schools, with a full history for every book.",
    tag: "Textbook Exchange · Impact",
  },
  {
    icon: "leaf",
    title: "Education",
    text: "Short lessons on responsible consumption and reuse, connected to what schools actually do.",
    tag: "Sustainability Hub",
  },
];

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "target", title: "Identify", text: "Find the regions where out-of-school burden and learning deficits are highest." },
  { icon: "heart", title: "Support", text: "Schools review flagged students, with each score showing the rules behind it." },
  { icon: "cycle", title: "Circulate", text: "Recover textbooks after the session, grade them, and move them to schools that need them." },
  { icon: "gauge", title: "Measure", text: "Count books reused and purchases avoided, keeping capacity gains separate from cash savings." },
];

const ROLES: { icon: IconName; title: string; text: string }[] = [
  { icon: "map", title: "Ministry", text: "Sees regional priorities, every school, and system-wide impact." },
  { icon: "school", title: "School administrators", text: "Manage their school's students, textbooks and needs." },
  { icon: "cap", title: "Teachers", text: "See their students' risk factors and record interventions." },
];

// The workflow as a closed loop. Nodes sit on a ring; the ring animates to show flow.
function LoopArt() {
  const nodes: { label: string; icon: IconName; x: number; y: number }[] = [
    { label: "Identify", icon: "target", x: 200, y: 52 },
    { label: "Support", icon: "heart", x: 348, y: 200 },
    { label: "Circulate", icon: "cycle", x: 200, y: 348 },
    { label: "Measure", icon: "gauge", x: 52, y: 200 },
  ];
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="Identify, support, circulate and measure, in a closed loop">
      <defs>
        <radialGradient id="core" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#5a3cc4" />
          <stop offset="100%" stopColor="#3b1e90" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="148" fill="none" stroke="#d6dee6" strokeWidth="1.5" />
      <g className="flow" fill="none" stroke="#116eee" strokeWidth="2.5">
        <path d="M200 52 A148 148 0 0 1 348 200" />
        <path d="M348 200 A148 148 0 0 1 200 348" />
        <path d="M200 348 A148 148 0 0 1 52 200" />
        <path d="M52 200 A148 148 0 0 1 200 52" />
      </g>
      <circle cx="200" cy="200" r="74" fill="url(#core)" />
      <text x="200" y="196" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="800" letterSpacing="3">KIPA</text>
      <text x="200" y="218" textAnchor="middle" fill="#cfe0ff" fontSize="11" letterSpacing="1.5">CLOSED LOOP</text>
      {nodes.map((n) => (
        <g key={n.label}>
          <circle cx={n.x} cy={n.y} r="42" fill="#FFFFFF" stroke="#116eee" strokeWidth="1.5" />
          <foreignObject x={n.x - 12} y={n.y - 24} width="24" height="24">
            <div style={{ color: "#116eee", display: "flex" }}>
              <Icon name={n.icon} size={24} />
            </div>
          </foreignObject>
          <text x={n.x} y={n.y + 22} textAnchor="middle" fill="#252b2f" fontSize="12" fontWeight="700">
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Landing() {
  return (
    <div className="site">
      <header className="site-header">
        <div className="wordmark">
          <span className="brand-mark-sm">K</span>KIPA
        </div>
        <nav>
          <a href="#pillars">Platform</a>
          <a href="#how">How it works</a>
          <a href="#roles">Roles</a>
          <Link href="/dashboard" className="header-cta">Sign in</Link>
        </nav>
      </header>

      <main>
        <section className="hero-band">
          <div className="wrap hero">
            <div>
              <div className="eyebrow">Education retention · Circular resources</div>
              <h1>Don&apos;t waste educational potential. Preserve it.</h1>
              <p className="lead">
                KIPA shows where education support is needed most, helps schools keep students enrolled, and makes
                learning materials last longer.
              </p>
              <div className="cta-row">
                <Link href="/dashboard" className="btn-lg">Open the platform</Link>
                <a href="#how" className="btn-lg ghost">See how it works</a>
              </div>
              <p className="fine">Demonstration data. Scores support decisions; teachers make them.</p>
            </div>
            <div className="hero-art">
              <LoopArt />
            </div>
          </div>
        </section>

        <div className="wrap">
          <div className="stat-strip">
            {STATS.map((s) => (
              <div key={s.label} className="stat-cell">
                <div className="num">{s.value}</div>
                <div className="lbl">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        <section id="pillars" className="section tint">
          <div className="wrap">
            <div className="eyebrow">The platform</div>
            <h2>Three connected parts</h2>
            <p className="section-intro">
              Analysis shows where to act. Circulation and learning turn that action into lasting use.
            </p>
            <div className="grid-3">
              {PILLARS.map((p) => (
                <div key={p.title} className="card lift accent-top">
                  <div className="icon-badge"><Icon name={p.icon} /></div>
                  <h3>{p.title}</h3>
                  <p className="muted">{p.text}</p>
                  <span className="tag">{p.tag}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="section">
          <div className="wrap">
            <div className="eyebrow">How it works</div>
            <h2>From regional data to classroom action</h2>
            <p className="section-intro">One workflow, not a set of separate tools.</p>
            <div className="grid-4">
              {STEPS.map((s, i) => (
                <div key={s.title} className="card lift step">
                  <div className="step-top">
                    <div className="icon-badge soft"><Icon name={s.icon} /></div>
                    <span className="step-label">Step {i + 1}</span>
                  </div>
                  <h3>{s.title}</h3>
                  <p className="muted">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="roles" className="section tint">
          <div className="wrap">
            <div className="eyebrow">Access</div>
            <h2>Each role sees what it needs</h2>
            <p className="section-intro">
              Access is enforced by the database, so every account is limited to its own role and school.
            </p>
            <div className="grid-3">
              {ROLES.map((r) => (
                <div key={r.title} className="card lift">
                  <div className="icon-badge soft"><Icon name={r.icon} /></div>
                  <h3>{r.title}</h3>
                  <p className="muted">{r.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="cta-band">
              <h2>See the platform in action</h2>
              <p className="section-intro">Sign in to explore the modules with demonstration data.</p>
              <Link href="/dashboard" className="btn-lg light">Open the platform</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          KIPA is a demonstration platform. It supports SDG 4 (Quality Education) and SDG 12 (Responsible Consumption and Production).
        </div>
      </footer>
    </div>
  );
}
