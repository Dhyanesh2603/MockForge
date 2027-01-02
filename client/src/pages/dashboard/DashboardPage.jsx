import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowRight,
  Search,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import NavBar from "../../components/NavBar";

/* ── Compact Metric Cell (inside hairline-divided summary bar) ─────────────── */
function MetricCell({ label, value, sub, tone = "neutral" }) {
  const toneColor =
    tone === "green"
      ? "var(--green)"
      : tone === "amber"
      ? "var(--amber)"
      : "var(--text)";

  return (
    <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text2)" }}>{label}</span>
      <div className="tabular-nums" style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 28, lineHeight: 1.1, color: toneColor }}>
          {value}
        </span>
        {sub && (
          <span style={{ fontSize: 14, color: "var(--text3)" }}>
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}

/* ── Interview Session Row (Clean hairline table row, no card soup) ────────── */
function InterviewRow({ interview }) {
  const done = interview.status === "completed";
  const score = interview.overall_score;
  const scoreColor = score >= 75 ? "var(--green)" : score >= 50 ? "var(--amber)" : "var(--red)";

  const diffColor =
    interview.difficulty === "Hard"
      ? "var(--red)"
      : interview.difficulty === "Medium"
      ? "var(--amber)"
      : "var(--green)";

  return (
    <div
      className="ruled-row"
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(200px, 2fr) minmax(110px, 0.9fr) minmax(110px, 0.9fr) minmax(80px, 0.7fr) auto",
        alignItems: "center",
        gap: 16,
        padding: "16px 12px",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontWeight: 600,
            fontSize: 16,
            color: "var(--text)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {interview.role}
        </div>
        <div
          style={{
            fontSize: 14,
            color: "var(--text3)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {interview.tech_stack}
        </div>
      </div>

      <div style={{ fontSize: 14, fontWeight: 600, color: diffColor }}>
        {interview.difficulty}
      </div>

      <div style={{ fontSize: 14, fontWeight: 500, color: done ? "var(--green)" : "var(--amber)" }}>
        {done ? "Completed" : "In progress"}
      </div>

      <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 700, textAlign: "right", color: done && typeof score === "number" ? scoreColor : "var(--text3)" }}>
        {done && typeof score === "number" ? `${score}/100` : "—"}
      </div>

      <div style={{ justifySelf: "end" }}>
        {done ? (
          <Link
            to={`/results/${interview.id}`}
            className="btn-press"
            style={{
              minHeight: 40,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "0 14px",
              borderRadius: 10,
              background: "var(--bg2)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            <span>View report</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        ) : (
          <Link
            to={`/interviews/${interview.id}`}
            className="btn-press"
            style={{
              minHeight: 40,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "0 14px",
              borderRadius: 10,
              background: "var(--forge)",
              border: "1px solid var(--border-dark)",
              color: "var(--forge-contrast)",
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            <span>Resume</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}

const SkeletonRow = () => (
  <div
    style={{
      height: 72,
      borderBottom: "1px solid var(--border)",
      background: "var(--surface-subtle)",
    }}
  />
);

const QUICK_LAUNCH = [
  { to: "/adaptive", title: "Adaptive practice", desc: "Dynamic voice and text Q&A" },
  { to: "/coding/new", title: "Coding arena", desc: "Python, C++, Java, and JS sandbox" },
  { to: "/clash", title: "1v1 clash", desc: "Live head-to-head room" },
  { to: "/analytics", title: "Analytics", desc: "Speech, gaze, and score trends" },
];

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [user, loading, navigate]);

  useEffect(() => {
    const fetchInterviews = async () => {
      try {
        const token = await user.getIdToken();
        const r = await api.get("/interviews", { headers: { Authorization: `Bearer ${token}` } });
        setInterviews(r.data.interviews || []);
      } catch (e) {
        console.error(e);
      } finally {
        setPageLoading(false);
      }
    };
    if (user) fetchInterviews();
  }, [user]);

  const total = interviews.length;
  const completed = interviews.filter((i) => i.status === "completed").length;
  const inProg = total - completed;
  const scored = interviews.filter((i) => i.status === "completed" && typeof i.overall_score === "number");
  const avg = scored.length > 0 ? Math.round(scored.reduce((a, i) => a + i.overall_score, 0) / scored.length) : 0;
  const trend = scored.slice(-5).map((i) => i.overall_score);

  const filtered = interviews.filter((item) => {
    const matchesStatus = filter === "all" || item.status === filter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (item.role || "").toLowerCase().includes(q) ||
      (item.tech_stack || "").toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  if (loading) {
    return (
      <div style={{ minHeight: "100dvh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            border: "2px solid var(--border-strong)",
            borderTopColor: "var(--text)",
          }}
          className="asp"
        />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--text)" }}>
      <NavBar />

      <main id="main-content" style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 24px 80px" }}>
        {/* Direct Workspace Header (No eyebrow kicker, no marketing hero) */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
          <div>
            <h1 style={{ fontWeight: 700, fontSize: "clamp(1.75rem, 3vw, 2.25rem)", color: "var(--text)", margin: "0 0 6px" }}>
              Welcome back, {user?.displayName?.split(" ")[0] || "Engineer"}
            </h1>
            <p style={{ color: "var(--text2)", fontSize: 16, margin: 0 }}>
              {avg > 0 ? `Average score ${avg}/100 across ${scored.length} evaluated session${scored.length !== 1 ? "s" : ""}. ` : ""}
              Launch a practice mode or resume a previous session.
            </p>
          </div>

          <Link
            to="/create-interview"
            className="btn-press"
            style={{
              minHeight: 44,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "var(--forge)",
              color: "var(--forge-contrast)",
              border: "1px solid var(--border-dark)",
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 600,
              padding: "0 18px",
              borderRadius: 10,
              whiteSpace: "nowrap",
            }}
          >
            <Plus size={16} aria-hidden="true" />
            <span>New mock interview</span>
          </Link>
        </div>

        {/* Unified Summary Metrics Strip (Hairline divided, tabular-nums) */}
        <section aria-label="Summary metrics" style={{ marginBottom: 28 }}>
          <div
            className="workbench-panel"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              overflow: "hidden",
            }}
          >
            <MetricCell label="Total sessions" value={total} />
            <MetricCell
              label="Completed"
              value={completed}
              sub={total > 0 ? `${Math.round((completed / total) * 100)}%` : ""}
              tone="green"
            />
            <MetricCell label="In progress" value={inProg} tone={inProg > 0 ? "amber" : "neutral"} />
            <MetricCell label="Average score" value={avg > 0 ? avg : "—"} sub={avg > 0 ? "/100" : ""} />
          </div>
        </section>

        {/* Quick-Launch Horizontal Strip */}
        <section aria-label="Quick launch" style={{ marginBottom: 32 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              borderTop: "1px solid var(--border)",
              borderBottom: "1px solid var(--border)",
            }}
          >
            {QUICK_LAUNCH.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="ruled-row"
                style={{
                  padding: "16px 14px",
                  textDecoration: "none",
                  color: "inherit",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  borderBottom: "none",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text)" }}>{item.title}</div>
                  <div style={{ fontSize: 14, color: "var(--text3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.desc}
                  </div>
                </div>
                <ArrowRight size={16} color="var(--text3)" aria-hidden="true" style={{ flexShrink: 0 }} />
              </Link>
            ))}
          </div>
        </section>

        {/* Compact Score Trend */}
        {trend.length >= 2 && (
          <section className="workbench-panel" style={{ padding: "20px 24px", marginBottom: 32 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 2px", color: "var(--text)" }}>Recent score trend</h2>
                <p style={{ fontSize: 14, color: "var(--text3)", margin: 0 }}>Last {trend.length} completed interviews</p>
              </div>
              <div className="tabular-nums" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 600 }}>
                {trend[trend.length - 1] >= trend[0] ? (
                  <TrendingUp size={16} color="var(--green)" aria-hidden="true" />
                ) : (
                  <TrendingDown size={16} color="var(--red)" aria-hidden="true" />
                )}
                <span style={{ color: trend[trend.length - 1] >= trend[0] ? "var(--green)" : "var(--red)" }}>
                  {trend[trend.length - 1] - trend[0] >= 0 ? "+" : ""}
                  {trend[trend.length - 1] - trend[0]} pts
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 76 }}>
              {trend.map((s, i) => {
                const col = s >= 75 ? "var(--green)" : s >= 50 ? "var(--amber)" : "var(--red)";
                return (
                  <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                    <span className="tabular-nums" style={{ fontSize: 14, fontWeight: 600, color: col }}>{s}</span>
                    <div style={{ width: "100%", background: col, borderRadius: "6px 6px 0 0", height: `${Math.max(8, (s / 100) * 48)}px`, opacity: 0.85 }} />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Interview History */}
        <section aria-label="Interview history">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
            <h2 style={{ fontWeight: 700, fontSize: 20, color: "var(--text)", margin: 0 }}>Interview history</h2>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <Search size={16} color="var(--text3)" aria-hidden="true" style={{ position: "absolute", left: 12, pointerEvents: "none" }} />
                <input
                  type="search"
                  aria-label="Search interviews by role or stack"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by role or stack..."
                  style={{
                    minHeight: 42,
                    padding: "0 12px 0 36px",
                    borderRadius: 10,
                    fontSize: 16,
                    width: 240,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                  }}
                />
              </div>

              {/* Connected Segmented Filter Control */}
              <div role="tablist" aria-label="Filter by status" style={{ display: "flex", gap: 2, background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 12, padding: 4 }}>
                {[
                  ["all", "All"],
                  ["completed", "Completed"],
                  ["started", "In progress"],
                ].map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={filter === v}
                    onClick={() => setFilter(v)}
                    className="btn-press"
                    style={{
                      minHeight: 34,
                      padding: "0 14px",
                      borderRadius: 8,
                      border: "none",
                      cursor: "pointer",
                      fontSize: 14,
                      fontWeight: 600,
                      color: filter === v ? "var(--forge-contrast)" : "var(--text2)",
                      background: filter === v ? "var(--forge)" : "transparent",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            {pageLoading ? (
              <div style={{ borderTop: "1px solid var(--border)" }}>
                {[1, 2, 3].map((i) => (
                  <SkeletonRow key={i} />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="workbench-panel" style={{ padding: "48px 24px", textAlign: "center" }}>
                <h3 style={{ fontWeight: 700, fontSize: 20, color: "var(--text)", margin: "0 0 8px" }}>
                  {searchQuery.trim() ? "No matching sessions" : "No interviews yet"}
                </h3>
                <p style={{ color: "var(--text2)", fontSize: 16, maxWidth: "46ch", margin: "0 auto 24px" }}>
                  {searchQuery.trim()
                    ? "Try clearing your search filter or switching tabs."
                    : "Create your first mock interview or jump straight into Adaptive Practice or Coding Arena."}
                </p>
                <Link
                  to="/create-interview"
                  className="btn-press"
                  style={{
                    minHeight: 44,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    background: "var(--forge)",
                    color: "var(--forge-contrast)",
                    border: "1px solid var(--border-dark)",
                    textDecoration: "none",
                    fontSize: 14,
                    fontWeight: 600,
                    padding: "0 20px",
                    borderRadius: 10,
                  }}
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>Create first interview</span>
                </Link>
              </div>
            ) : (
              <div style={{ borderTop: "1px solid var(--border)", minWidth: 640 }}>
                {filtered.map((item) => (
                  <InterviewRow key={item.id} interview={item} />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
