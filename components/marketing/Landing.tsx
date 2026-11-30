"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";

const STATS = [
  { value: "155", label: "Countries ranked in Priority Index" },
  { value: "4", label: "Historical education datasets merged" },
  { value: "3", label: "Dedicated role portals" },
  { value: "SDG 4 · 12", label: "Quality education & circular reuse" },
];

const WORKFLOW: { num: string; title: string; text: string }[] = [
  {
    num: "01",
    title: "Identify regional need",
    text: "Combine out-of-school burden, transition loss, and learning-adjusted years to rank regions transparently.",
  },
  {
    num: "02",
    title: "Flag & support students",
    text: "Rules-based early warning explains every risk factor so teachers can log targeted support early.",
  },
  {
    num: "03",
    title: "Recover & circulate books",
    text: "Register textbooks with QR codes, grade returned condition A–D, and match surplus copies to school shortages.",
  },
  {
    num: "04",
    title: "Measure & educate",
    text: "Track verified replacement purchases avoided alongside classroom sustainability lessons and quizzes.",
  },
];

const PORTALS: { icon: IconName; role: string; summary: string; items: string[] }[] = [
  {
    icon: "map",
    role: "Ministry & Network Planners",
    summary: "Allocate national support and cross-region textbook transfers where data shows the steepest drop-off.",
    items: [
      "Country Priority Risk Index (PRI) with indicator years",
      "Policy action proposals & decision audit log",
      "Cross-region textbook transfer approvals",
    ],
  },
  {
    icon: "building",
    role: "School Administrators",
    summary: "Run pseudonymous student rosters, monitor at-risk counts, and manage circular textbook stock and needs.",
    items: [
      "School overview, enrolment & risk breakdown",
      "QR textbook inventory, condition grading & requests",
      "Material reuse & intervention coverage reports",
    ],
  },
  {
    icon: "userCheck",
    role: "Classroom Teachers",
    summary: "Review explainable student alerts, record follow-up interventions, and run SDG 12 lessons with classes.",
    items: [
      "Student retention watchlist & factor breakdown",
      "Follow-up queue (open, in progress, closed)",
      "Interactive sustainability lessons & class quizzes",
    ],
  },
];

export default function Landing() {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [booksImgFailed, setBooksImgFailed] = useState(false);

  return (
    <div className="site">
      {/* Three-Zone Top Bar Contract */}
      <header className="site-header">
        <div className="site-header-inner">
          <Link href="/" className="wordmark" aria-label="KIPA home">
            <img
              src="/assets/aistudio/Kipa_Education_Growth_Logo_701cc687.png"
              alt="KIPA — Keep Students Learning. Build a Sustainable Future."
              width={78}
              height={52}
              referrerPolicy="no-referrer"
              className="brand-logo-header"
            />
          </Link>
          <nav className="site-nav" aria-label="Landing sections">
            <a href="#platform">Platform</a>
            <a href="#workflow">Workflow</a>
            <a href="#portals">Portals</a>
            <a href="#impact">Data Honesty</a>
          </nav>
          <Link href="/dashboard" className="header-cta">
            Open Platform
            <Icon name="arrowRight" size={16} />
          </Link>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero-section">
          <div className="wrap">
            <div className="hero-split">
              <div className="hero-copy">
                <div className="kicker">Education retention &amp; circular resources</div>
                <h1>Don&apos;t waste educational potential. Preserve it.</h1>
                <p className="hero-lead">
                  KIPA connects regional education intelligence, explainable student retention workflows, and QR-tracked
                  textbook circulation in one platform for ministries, schools, and teachers.
                </p>
                <div className="cta-row">
                  <Link href="/dashboard" className="btn-primary-lg">
                    Open the platform
                    <Icon name="arrowRight" size={18} />
                  </Link>
                  <a href="#portals" className="btn-ghost-lg">
                    Explore portals
                  </a>
                </div>
                <div className="meta-line" style={{ marginTop: 18 }}>
                  <span>Real country-level PRI datasets</span>
                  <span aria-hidden="true">·</span>
                  <span>Demonstration school &amp; teacher records</span>
                  <span aria-hidden="true">·</span>
                  <span>Human review required on every score</span>
                </div>
              </div>

              <div className="hero-media">
                {!heroImgFailed ? (
                  <img
                    src="/images/hero_kipa_classroom.jpg"
                    alt="Teacher guiding secondary school students with textbooks in a sunlit classroom"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                  />
                ) : (
                  <div
                    style={{
                      height: "100%",
                      minHeight: 340,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      alignItems: "center",
                      padding: 32,
                      textAlign: "center",
                      background: "linear-gradient(135deg, #eff6ff 0%, #ecfdf5 100%)",
                    }}
                  >
                    <Icon name="school" size={44} />
                    <strong style={{ marginTop: 12 }}>KIPA Classroom &amp; Resource Network</strong>
                    <span className="muted small">Retention support paired with circular textbooks</span>
                  </div>
                )}
              </div>
            </div>

            <div className="hero-kpi-bar">
              {STATS.map((s) => (
                <div key={s.label} className="hero-kpi-cell">
                  <div className="hero-kpi-num">{s.value}</div>
                  <div className="hero-kpi-lbl">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Three Pillars — Asymmetric Bento */}
        <section id="platform" className="section">
          <div className="wrap">
            <div className="section-head">
              <div className="kicker">Three integrated pillars</div>
              <h2>From macro diagnosis to classroom reuse</h2>
              <p className="muted">
                Instead of isolated dashboards, KIPA links national priority intelligence with school operations and
                measurable material recovery.
              </p>
            </div>

            <div className="bento-grid">
              <div className="bento-card bento-wide">
                <div className="icon-box">
                  <Icon name="chart" size={20} />
                </div>
                <div className="meta-line" style={{ marginBottom: 8 }}>
                  <span>Pillar 01</span>
                  <span aria-hidden="true">·</span>
                  <span>Priority Intelligence &amp; Early Warning</span>
                </div>
                <h3>Find where need is urgent and intervene before dropout happens</h3>
                <p className="muted" style={{ marginBottom: 16 }}>
                  The Priority Risk Index merges out-of-school volume (40%), primary-to-secondary transition loss (35%),
                  and learning-adjusted years deficit (25%) across 155 countries. At the school level, transparent
                  rules flag attendance drops, grade declines, and repeated absences so teachers act early.
                </p>
                <div className="grid-2">
                  <div style={{ padding: 14, background: "var(--surface)", borderRadius: 8 }}>
                    <div className="small muted">Regional Intelligence</div>
                    <strong className="tabular" style={{ fontSize: 16 }}>
                      155 countries ranked
                    </strong>
                  </div>
                  <div style={{ padding: 14, background: "var(--surface)", borderRadius: 8 }}>
                    <div className="small muted">Student Risk Scoring</div>
                    <strong style={{ fontSize: 16 }}>100% explainable rules</strong>
                  </div>
                </div>
              </div>

              <div className="bento-card bento-narrow">
                <div className="bento-media" style={{ marginBottom: 16 }}>
                  {!booksImgFailed ? (
                    <img
                      src="/images/textbook_circulation_hub.jpg"
                      alt="School textbooks graded and labeled with QR inventory bands"
                      referrerPolicy="no-referrer"
                      onError={() => setBooksImgFailed(true)}
                    />
                  ) : (
                    <div
                      style={{
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "var(--emerald-soft)",
                        color: "var(--emerald)",
                      }}
                    >
                      <Icon name="qr" size={40} />
                    </div>
                  )}
                </div>
                <div className="meta-line" style={{ marginBottom: 6 }}>
                  <span>Pillar 02</span>
                  <span aria-hidden="true">·</span>
                  <span>QR Textbook Exchange</span>
                </div>
                <h3>Circulate reusable books between schools</h3>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Grade returned books A–D, match surplus stock to logged school needs, and preserve append-only
                  transfer history.
                </p>
              </div>

              <div className="bento-card bento-full">
                <div className="grid-2" style={{ alignItems: "center" }}>
                  <div>
                    <div className="icon-box emerald">
                      <Icon name="leaf" size={20} />
                    </div>
                    <div className="meta-line" style={{ marginBottom: 6 }}>
                      <span>Pillar 03</span>
                      <span aria-hidden="true">·</span>
                      <span>Sustainability Learning Hub · SDG 12</span>
                    </div>
                    <h3>Connect classroom sustainability lessons to real textbook reuse</h3>
                    <p className="muted" style={{ marginBottom: 0 }}>
                      Short, low-bandwidth lessons and classroom quizzes teach students why returning, repairing, and
                      sharing textbooks saves paper, water, and school budgets.
                    </p>
                  </div>
                  <div className="grid-2">
                    <div style={{ padding: 16, border: "1px solid var(--line)", borderRadius: 8 }}>
                      <strong style={{ display: "block", marginBottom: 4 }}>4 Classroom Modules</strong>
                      <span className="small muted">Reuse economics, book care, paper lifecycle, circular schools</span>
                    </div>
                    <div style={{ padding: 16, border: "1px solid var(--line)", borderRadius: 8 }}>
                      <strong style={{ display: "block", marginBottom: 4 }}>No Student Logins Needed</strong>
                      <span className="small muted">Teachers project lessons and run quizzes together in class</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closed-loop workflow */}
        <section id="workflow" className="section tinted">
          <div className="wrap">
            <div className="section-head">
              <div className="kicker">Operational loop</div>
              <h2>Four steps from data to material reuse</h2>
              <p className="muted">Every module writes to a shared state so regional decisions, school rosters, and textbook transfers stay synchronized.</p>
            </div>
            <div className="workflow-list">
              {WORKFLOW.map((step) => (
                <div key={step.num} className="workflow-step">
                  <div className="workflow-num">{step.num}</div>
                  <h3>{step.title}</h3>
                  <p className="muted" style={{ marginBottom: 0 }}>{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Role-based Portals */}
        <section id="portals" className="section">
          <div className="wrap">
            <div className="section-head">
              <div className="kicker">Multi-role architecture</div>
              <h2>Dedicated portals for Ministry, Schools, and Teachers</h2>
              <p className="muted">
                In live mode, PostgreSQL row-level security isolates every school&apos;s student and inventory records. In
                demonstration mode, switch cleanly between all three portals from the sidebar.
              </p>
            </div>

            <div className="grid-3">
              {PORTALS.map((portal) => (
                <div key={portal.role} className="bento-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div className="icon-box">
                      <Icon name={portal.icon} size={20} />
                    </div>
                    <h3>{portal.role}</h3>
                    <p className="muted">{portal.summary}</p>
                    <hr className="divider" />
                    <ul className="clean-list" style={{ fontSize: 13 }}>
                      {portal.items.map((item) => (
                        <li key={item} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                          <span style={{ color: "var(--emerald)", marginTop: 2, flexShrink: 0 }}>
                            <Icon name="check" size={14} />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Data Honesty & Impact Separation */}
        <section id="impact" className="section tinted">
          <div className="wrap">
            <div className="bento-card">
              <div className="grid-2" style={{ alignItems: "center", gap: 32 }}>
                <div>
                  <div className="kicker">Responsible measurement</div>
                  <h2>Honest separation of data and impact</h2>
                  <p className="muted">
                    KIPA separates real historical country datasets from demonstration school records, and separates
                    material reuse, verified avoided purchases, and teacher capacity preserved so no metric is
                    overclaimed.
                  </p>
                </div>
                <div className="stack">
                  <div style={{ padding: 14, border: "1px solid var(--line)", borderRadius: 8 }}>
                    <strong>Material value</strong>
                    <div className="small muted">Recovered books redistributed and estimated paper saved</div>
                  </div>
                  <div style={{ padding: 14, border: "1px solid var(--line)", borderRadius: 8 }}>
                    <strong>Financial value</strong>
                    <div className="small muted">Only request-linked transfers multiplied by a verified unit price</div>
                  </div>
                  <div style={{ padding: 14, border: "1px solid var(--line)", borderRadius: 8 }}>
                    <strong>Capacity preserved</strong>
                    <div className="small muted">Reported as teaching capacity retained, never inflated into cash savings</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="closing-band" style={{ marginTop: 32 }}>
              <div>
                <h2>Explore the Ministry, School, and Teacher portals</h2>
                <p>
                  Open the live workspace to inspect the 155-country Priority Index, manage school rosters, record
                  teacher interventions, and circulate QR-tracked textbooks.
                </p>
              </div>
              <Link href="/dashboard" className="btn-primary-lg" style={{ background: "var(--emerald)" }}>
                Open Platform
                <Icon name="arrowRight" size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap site-footer-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img
              src="/assets/aistudio/Kipa_Education_Growth_Logo_701cc687.png"
              alt="KIPA"
              width={54}
              height={36}
              referrerPolicy="no-referrer"
              style={{ height: 36, width: "auto", display: "block", objectFit: "contain" }}
            />
            <span>KIPA · Knowledge, Inclusion and Preservation Architecture</span>
          </div>
          <div>Aligned with SDG 4 (Quality Education) &amp; SDG 12 (Responsible Consumption and Production)</div>
        </div>
      </footer>
    </div>
  );
}
