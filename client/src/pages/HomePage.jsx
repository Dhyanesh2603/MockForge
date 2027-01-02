import { Link } from "react-router-dom";
import { useState } from "react";
import NavBar from "../components/NavBar";
import BrandLogo from "../components/BrandLogo";
import { ArrowRight, ChevronDown } from "lucide-react";

const MODES = [
  {
    to: "/adaptive",
    title: "Adaptive practice",
    meta: "No sign-in required",
    desc: "Questions scale from foundational to mastery based on your spoken or written answer depth.",
    cta: "Start practice",
  },
  {
    to: "/coding/new",
    title: "Coding arena",
    meta: "Python, C++ 20, Java 21, Node.js",
    desc: "Write, compile, and run code in an isolated native sandbox with custom stdin and hidden test cases.",
    cta: "Open compiler",
  },
  {
    to: "/clash",
    title: "1v1 code clash",
    meta: "Synced multiplayer room",
    desc: "Compete head to head on the same algorithmic prompt with live progress and automated judging.",
    cta: "Enter lobby",
  },
  {
    to: "/create-interview",
    title: "Proctored mock interview",
    meta: "Client-side integrity checks",
    desc: "Full role-tailored interview simulation with local gaze alignment checks, audio clarity, and scoring.",
    cta: "Configure mock",
  },
];

const FAQS = [
  {
    q: "How does the AI evaluate answers?",
    a: "MockForge scores responses against role-specific technical rubrics covering accuracy, architectural depth, and clarity, producing an objective breakdown rather than generic praise.",
  },
  {
    q: "Does proctoring stream my video to any server?",
    a: "No. Integrity checks run entirely client-side in your browser using MediaPipe. Only computed session flags such as gaze alignment and tab switches are saved to your report.",
  },
  {
    q: "What languages can I compile in the Coding Arena?",
    a: "You can write and execute Python 3, C++ 20, Java 21, and JavaScript (Node.js) directly in the sandbox with auto-indentation, starter imports, and custom stdin.",
  },
];

export default function HomePage() {
  const [activeFaq, setActiveFaq] = useState(null);

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--text)", overflowX: "hidden" }}>
      <NavBar />

      <main id="main-content">
        {/* ── HERO SECTION (Centered monumental type, <= 20 words, one primary CTA) ── */}
        <section style={{ maxWidth: 960, margin: "0 auto", padding: "72px 24px 52px", textAlign: "center" }}>
          <h1
            style={{
              fontSize: "clamp(2.5rem, 5.8vw, 4.5rem)",
              fontWeight: 700,
              letterSpacing: "-0.035em",
              lineHeight: 1.04,
              margin: "0 0 20px",
              color: "var(--text)",
            }}
          >
            Technical interviews that adapt to your depth.
          </h1>

          <p
            style={{
              fontSize: 16,
              lineHeight: 1.6,
              color: "var(--text2)",
              margin: "0 auto 32px",
              maxWidth: "52ch",
            }}
          >
            Practice voice interviews, compile real code in an isolated sandbox, and race peers in 1v1 coding clashes.
          </p>

          <Link
            to="/adaptive"
            className="btn-press"
            style={{
              minHeight: 46,
              padding: "0 24px",
              borderRadius: 10,
              background: "var(--forge)",
              border: "1px solid var(--border-dark)",
              color: "var(--forge-contrast)",
              fontSize: 14,
              fontWeight: 600,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>Start adaptive practice</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>

        {/* ── LIVE WORKBENCH STAGE (Hairline split, zero fake browser chrome or nested card soup) ── */}
        <section aria-label="Workbench preview" style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 72px" }}>
          <div className="workbench-panel" style={{ overflow: "hidden" }}>
            <div
              style={{
                padding: "12px 20px",
                borderBottom: "1px solid var(--border)",
                background: "var(--surface-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
                fontSize: 14,
                color: "var(--text2)",
              }}
            >
              <span style={{ color: "var(--text)", fontWeight: 600 }}>Interview workbench</span>
              <span className="tabular-nums" style={{ color: "var(--text3)" }}>
                Question 3 of 10
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                background: "var(--surface)",
              }}
              className="grid-stack-mobile"
            >
              {/* Left: Adaptive Dialogue */}
              <div style={{ padding: "24px 20px", borderRight: "1px solid var(--border)", minWidth: 0 }}>
                <p style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600, color: "var(--amber)" }}>
                  Advanced follow-up
                </p>

                <h2 style={{ margin: "0 0 16px", fontSize: 20, fontWeight: 700, lineHeight: 1.35, color: "var(--text)" }}>
                  How does the browser event loop coordinate microtasks and macrotasks during React 18 hydration?
                </h2>

                <p style={{ margin: "0 0 16px", fontSize: 16, color: "var(--text2)", lineHeight: 1.6, maxWidth: "56ch" }}>
                  Microtasks queued through promises flush before the next paint cycle, while macrotasks such as timers wait for the following loop tick.
                </p>

                <p className="tabular-nums" style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "var(--green)" }}>
                  Voice transcript captured · 98% confidence
                </p>
              </div>

              {/* Right: Code Sandbox */}
              <div style={{ padding: "24px 20px", background: "var(--surface-subtle)", minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, fontSize: 14 }}>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "var(--text)", fontWeight: 600 }}>
                    solution.py
                  </span>
                  <span className="tabular-nums" style={{ color: "var(--green)", fontWeight: 600 }}>
                    2/2 tests passed · 18ms
                  </span>
                </div>

                <pre
                  style={{
                    margin: 0,
                    padding: "16px",
                    borderRadius: 8,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 13.5,
                    lineHeight: 1.7,
                    color: "var(--text)",
                    overflowX: "auto",
                  }}
                >
                  <code>{`def longest_substring(s: str) -> int:
    seen, left, best = {}, 0, 0
    for right, ch in enumerate(s):
        if ch in seen and seen[ch] >= left:
            left = seen[ch] + 1
        seen[ch] = right
        best = max(best, right - left + 1)
    return best`}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* ── PRACTICE MODES (Ruled editorial rows, not a 4-card icon grid) ── */}
        <section style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 72px" }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 16px", color: "var(--text)" }}>
            Four ways to practice
          </h2>

          <div style={{ borderTop: "1px solid var(--border)" }}>
            {MODES.map((m) => (
              <Link
                key={m.to}
                to={m.to}
                className="ruled-row grid-stack-mobile"
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(180px, 1.1fr) minmax(240px, 2fr) auto",
                  alignItems: "center",
                  gap: 16,
                  padding: "20px 12px",
                  textDecoration: "none",
                  color: "inherit",
                }}
              >
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 2 }}>
                    {m.title}
                  </div>
                  <div style={{ fontSize: 14, color: "var(--text3)" }}>
                    {m.meta}
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: 16, color: "var(--text2)", lineHeight: 1.55, maxWidth: "56ch" }}>
                  {m.desc}
                </p>

                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--text)",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span>{m.cta}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ── FAQ ACCORDION ── */}
        <section style={{ maxWidth: 760, margin: "0 auto", padding: "0 24px 80px" }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 16px", color: "var(--text)" }}>
            Frequently asked questions
          </h2>

          <div style={{ borderTop: "1px solid var(--border)" }}>
            {FAQS.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div key={faq.q} style={{ borderBottom: "1px solid var(--border)" }}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className="btn-press"
                    style={{
                      width: "100%",
                      minHeight: 52,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 16,
                      padding: "16px 0",
                      border: "none",
                      background: "transparent",
                      color: "var(--text)",
                      fontSize: 16,
                      fontWeight: 600,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={18}
                      color="var(--text3)"
                      aria-hidden="true"
                      style={{
                        flexShrink: 0,
                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                    />
                  </button>
                  {isOpen && (
                    <p style={{ margin: "0 0 18px", fontSize: 16, color: "var(--text2)", lineHeight: 1.6, maxWidth: "62ch" }}>
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* ── FOOTER ── */}
      <footer
        style={{
          borderTop: "1px solid var(--border)",
          background: "var(--surface)",
          padding: "20px 24px",
          fontSize: 14,
          color: "var(--text3)",
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <BrandLogo size={24} to="/" showText={true} />
          <span>© {new Date().getFullYear()} MockForge. Technical interview and coding simulation platform.</span>
        </div>
      </footer>
    </div>
  );
}
