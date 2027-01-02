import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  TrendingUp,
  MapPin,
  Bot,
  BarChart3,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Plus,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import NavBar from "../../components/NavBar";
import ProctoringAuditCard from "../../components/proctoring/ProctoringAuditCard";
import ProctoringTimelineBar from "../../components/proctoring/ProctoringTimelineBar";
import { analyzeSpeech } from "../../utils/speechAnalytics";

/* ── Score Ring ────────────────────────────────────────────────────────────── */
function ScoreRing({ score, maxScore = 100, size = 144 }) {
  const r = 52;
  const C = 2 * Math.PI * r;
  const [off, setOff] = useState(C);
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;

  useEffect(() => {
    const t = setTimeout(() => setOff(C - (pct / 100) * C), 200);
    return () => clearTimeout(t);
  }, [pct, C]);

  const col = pct >= 75 ? "var(--green)" : pct >= 50 ? "var(--amber)" : "var(--red)";
  const bg = pct >= 75 ? "var(--green-subtle)" : pct >= 50 ? "var(--amber-subtle)" : "var(--red-subtle)";
  const lbl = pct >= 75 ? "Strong" : pct >= 50 ? "Good" : "Needs Work";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--bg3)" strokeWidth="8" />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={col}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={off}
            style={{ transformOrigin: "center", transform: "rotate(-90deg)", transition: "stroke-dashoffset 0.9s ease" }}
          />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 28, color: "var(--text)", lineHeight: 1 }}>
            {score}
          </span>
          <span style={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: "var(--text3)", marginTop: 3 }}>
            /{maxScore}
          </span>
        </div>
      </div>
      <span style={{ fontSize: 11.5, fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, padding: "3px 10px", borderRadius: 6, background: bg, color: col }}>
        {lbl}
      </span>
    </div>
  );
}

/* ── Horizontal Bar ────────────────────────────────────────────────────────── */
function Bar({ label, value, color = "var(--forge)" }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text2)" }}>{label}</span>
        <span style={{ fontSize: 12.5, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: "var(--text)" }}>
          {value}/100
        </span>
      </div>
      <div style={{ height: 7, background: "var(--bg3)", borderRadius: 999, overflow: "hidden" }}>
        <div style={{ height: "100%", background: color, borderRadius: 999, width: `${Math.min(100, Math.max(0, value))}%`, transition: "width 0.7s ease" }} />
      </div>
    </div>
  );
}

/* ── Radar SVG ─────────────────────────────────────────────────────────────── */
function Radar({ scores, labels }) {
  const vals = labels.map((_, i) => (scores[i] || 0) / 100);
  const cx = 100;
  const cy = 100;
  const R = 76;
  const a = (i) => (i / labels.length) * 2 * Math.PI - Math.PI / 2;
  const pt = (i, r) => [cx + r * Math.cos(a(i)), cy + r * Math.sin(a(i))];
  const poly = (pts) => pts.map((p) => p.join(",")).join(" ");
  const filled = vals.map((v, i) => pt(i, v * R));

  return (
    <svg viewBox="0 0 200 200" width="100%" style={{ maxWidth: 200, display: "block", margin: "0 auto" }} role="img" aria-label="Performance radar chart">
      {[0.25, 0.5, 0.75, 1].map((l) => (
        <polygon key={l} points={poly(labels.map((_, i) => pt(i, l * R)))} fill="none" stroke="var(--border)" strokeWidth="1" />
      ))}
      {labels.map((_, i) => {
        const [x, y] = pt(i, R);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--border)" strokeWidth="1" />;
      })}
      <polygon points={poly(filled)} fill="rgba(var(--forge-rgb), 0.14)" stroke="var(--forge)" strokeWidth="2" />
      {filled.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill="var(--forge)" stroke="var(--bg)" strokeWidth="1.5" />
      ))}
      {labels.map((l, i) => {
        const [x, y] = pt(i, R + 14);
        return (
          <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="9.5" fill="var(--text2)" fontFamily="Inter, sans-serif">
            {l}
          </text>
        );
      })}
    </svg>
  );
}

/* ── Per-question strip ────────────────────────────────────────────────────── */
function QStrip({ questions, scores, critiques, answers }) {
  const [sel, setSel] = useState(null);
  if (!scores?.length) return null;

  const answerMap = {};
  (answers || []).forEach((a) => {
    answerMap[String(a.question_id)] = a.answer_text;
  });

  return (
    <div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: sel !== null ? 14 : 0 }}>
        {scores.map((s, i) => {
          const col = s >= 75 ? "var(--green)" : s >= 50 ? "var(--amber)" : "var(--red)";
          const active = sel === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSel(active ? null : i)}
              className="btn-press"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
                padding: "7px 11px",
                borderRadius: 10,
                border: active ? "1.5px solid var(--border-dark)" : "1px solid var(--border)",
                background: active ? "var(--bg2)" : "var(--surface)",
                cursor: "pointer",
                minWidth: 52,
              }}
            >
              <span style={{ fontSize: 10.5, color: "var(--text3)", fontFamily: "'JetBrains Mono', monospace" }}>Q{i + 1}</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 14.5, color: col, lineHeight: 1 }}>{s}</span>
            </button>
          );
        })}
      </div>

      {sel !== null && (
        <div style={{ borderRadius: 12, padding: 16, background: "var(--bg2)", border: "1px solid var(--border)", marginTop: 8 }}>
          <p style={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: "var(--text3)", margin: "0 0 6px", fontWeight: 600 }}>
            Q{sel + 1} · SCORE {scores[sel]}/100
          </p>
          {questions[sel] && (
            <p style={{ fontSize: 14, color: "var(--text)", margin: "0 0 12px", lineHeight: 1.55, fontWeight: 600 }}>
              {questions[sel].question_text}
            </p>
          )}
          {questions[sel] && (
            <div style={{ padding: "10px 14px", borderRadius: 10, background: "var(--surface)", border: "1px solid var(--border)", marginBottom: 10 }}>
              <p style={{ fontSize: 11, color: "var(--text3)", margin: "0 0 4px", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>YOUR ANSWER</p>
              <p style={{ fontSize: 13, color: "var(--text2)", margin: 0, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                {answerMap[String(questions[sel].id)] || "No answer provided"}
              </p>
            </div>
          )}
          {critiques?.[sel] && (
            <div style={{ padding: "10px 14px", borderRadius: 10, background: "var(--surface)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text)", margin: "0 0 4px", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>AI CRITIQUE</p>
              <p style={{ fontSize: 13, color: "var(--text2)", margin: 0, lineHeight: 1.6 }}>{critiques[sel]}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Section Card ──────────────────────────────────────────────────────────── */
function Sec({ icon: Icon, title, content, tone = "neutral" }) {
  const color = tone === "green" ? "var(--green)" : tone === "red" ? "var(--red)" : "var(--text)";
  return (
    <section className="crisp-card" style={{ overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 18px", background: "var(--surface-subtle)", borderBottom: "1px solid var(--border)" }}>
        {Icon && <Icon size={15} color={color} aria-hidden="true" />}
        <h3 style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", margin: 0 }}>{title}</h3>
      </div>
      <div style={{ padding: "16px 18px" }}>
        <p style={{ fontSize: 13.5, color: "var(--text2)", lineHeight: 1.7, margin: 0, whiteSpace: "pre-line" }}>
          {content || "Not available."}
        </p>
      </div>
    </section>
  );
}

/* ── Expandable Answer Card ────────────────────────────────────────────────── */
function AnswerCard({ index, question, answerText, score, critique }) {
  const col = score >= 75 ? "var(--green)" : score >= 50 ? "var(--amber)" : "var(--red)";
  const bg = score >= 75 ? "var(--green-subtle)" : score >= 50 ? "var(--amber-subtle)" : "var(--red-subtle)";
  const [open, setOpen] = useState(false);

  return (
    <div className="crisp-card" style={{ overflow: "hidden" }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="btn-press"
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "14px 18px",
          border: "none",
          background: "transparent",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: 13.5,
            color: col,
          }}
        >
          {score}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: "var(--text3)", margin: "0 0 2px", fontWeight: 600 }}>
            QUESTION {index + 1}
          </p>
          <p style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", margin: 0, lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: open ? "normal" : "nowrap" }}>
            {question}
          </p>
        </div>
        <ChevronDown
          size={16}
          color="var(--text3)"
          aria-hidden="true"
          style={{ flexShrink: 0, transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.15s ease" }}
        />
      </button>

      {open && (
        <div style={{ padding: "0 18px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ padding: "12px 14px", borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--border)" }}>
            <p style={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: "var(--text3)", margin: "0 0 5px", fontWeight: 600 }}>YOUR ANSWER</p>
            <p style={{ fontSize: 13, color: answerText ? "var(--text2)" : "var(--text3)", margin: 0, lineHeight: 1.6, whiteSpace: "pre-wrap", fontStyle: answerText ? "normal" : "italic" }}>
              {answerText || "No answer provided"}
            </p>
          </div>
          {critique && (
            <div style={{ padding: "12px 14px", borderRadius: 10, background: "var(--surface-subtle)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: "var(--text)", margin: "0 0 5px", fontWeight: 600 }}>AI CRITIQUE</p>
              <p style={{ fontSize: 13, color: "var(--text2)", margin: 0, lineHeight: 1.6 }}>{critique}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── MAIN ──────────────────────────────────────────────────────────────────── */
export default function ResultPage() {
  const { interviewId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const tok = await user.getIdToken();
        const [rr, ir] = await Promise.all([
          api.get(`/results/${interviewId}`, { headers: { Authorization: `Bearer ${tok}` } }),
          api.get(`/interviews/${interviewId}`, { headers: { Authorization: `Bearer ${tok}` } }),
        ]);
        setResult(rr.data.result);
        setQuestions(ir.data.questions || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, interviewId]);

  if (loading) {
    return (
      <div style={{ minHeight: "100dvh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", border: "2px solid var(--border-strong)", borderTopColor: "var(--text)", margin: "0 auto 12px" }} className="asp" />
          <p style={{ color: "var(--text2)", fontSize: 14 }}>Loading evaluation report...</p>
        </div>
      </div>
    );
  }

  const s = result?.overallScore ?? result?.overall_score ?? 0;
  const tech = result?.technicalScore ?? 0;
  const comm = result?.communicationScore ?? 0;
  const clar = result?.clarityScore ?? 0;
  const qScores = result?.questionScores || [];
  const critiques = result?.questionCritiques || [];
  const skillGaps = result?.skillGaps || [];
  const strongTopics = result?.strongTopics || [];
  const candidateAnswers = result?.answers || [];

  const answerMap = {};
  candidateAnswers.forEach((a) => {
    answerMap[String(a.question_id)] = a.answer_text;
  });

  const bars = [
    { label: "Technical Knowledge", value: tech, color: "var(--forge)" },
    { label: "Communication", value: comm, color: "var(--green)" },
    { label: "Clarity", value: clar, color: "var(--amber)" },
  ];

  const tabs = [
    ["overview", "Overview"],
    ["answers", "Answers"],
    ["analysis", "Deep Analysis"],
    ["skills", "Skill Gaps"],
  ];

  const maxTotal = questions.length > 0 ? questions.length * 100 : 100;
  const speechStats = analyzeSpeech(answerMap);

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--text)" }}>
      <NavBar showLogout={false} />

      <main id="main-content" style={{ maxWidth: 920, margin: "0 auto", padding: "32px 24px 80px" }}>
        {/* Header + Tabs */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 26 }}>
          <div>
            <h1 style={{ fontWeight: 700, fontSize: "clamp(1.7rem, 3.2vw, 2.3rem)", margin: 0, color: "var(--text)" }}>
              Interview results
            </h1>
          </div>

          <div style={{ display: "flex", gap: 3, background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 10, padding: 3, flexWrap: "wrap" }}>
            {tabs.map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className="btn-press"
                style={{
                  padding: "6px 13px",
                  borderRadius: 7,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: tab === k ? "var(--forge-contrast)" : "var(--text2)",
                  background: tab === k ? "var(--forge)" : "transparent",
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* ── OVERVIEW ── */}
        {tab === "overview" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
              <div className="crisp-card" style={{ padding: 24, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <ScoreRing score={s} maxScore={maxTotal} />
                <p style={{ fontSize: 12, color: "var(--text3)", margin: "12px 0 2px" }}>Overall Score</p>
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", margin: 0 }}>
                  {s / maxTotal >= 0.75 ? "Strong performance" : s / maxTotal >= 0.5 ? "Solid effort" : s > 0 ? "Keep practicing" : "No answers submitted"}
                </p>
              </div>

              <div className="crisp-card" style={{ padding: 24, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <h2 style={{ fontWeight: 700, fontSize: 15.5, color: "var(--text)", margin: "0 0 18px" }}>Score Breakdown</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {bars.map((b) => (
                    <Bar key={b.label} {...b} />
                  ))}
                </div>
              </div>
            </div>

            {qScores.length > 0 && (
              <div className="crisp-card" style={{ padding: 22 }}>
                <h2 style={{ fontWeight: 700, fontSize: 15.5, color: "var(--text)", margin: "0 0 4px" }}>Per-Question Scores</h2>
                <p style={{ fontSize: 12.5, color: "var(--text3)", margin: "0 0 14px" }}>Select any question to inspect your answer and critique</p>
                <QStrip questions={questions} scores={qScores} critiques={critiques} answers={candidateAnswers} />
              </div>
            )}

            <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <Sec icon={TrendingUp} title="Strengths" content={result?.strengths} tone="green" />
              <Sec icon={MapPin} title="Areas to Improve" content={result?.weaknesses} tone="red" />
            </div>

            <Sec icon={Bot} title="AI Feedback" content={result?.feedback} />

            {/* Speech & Delivery Analytics */}
            <div className="crisp-card" style={{ padding: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <BarChart3 size={18} color="var(--text)" aria-hidden="true" />
                  <div>
                    <h2 style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", margin: 0 }}>Speech &amp; Delivery Analytics</h2>
                    <p style={{ fontSize: 12, color: "var(--text3)", margin: 0 }}>Pacing, filler density &amp; clarity</p>
                  </div>
                </div>
                <span className="mono-tag">{speechStats.confidenceScore}% DELIVERY SCORE</span>
              </div>

              <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: speechStats.recommendations.length > 0 ? 14 : 0 }}>
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--border)", textAlign: "center" }}>
                  <span style={{ fontSize: 11.5, color: "var(--text3)", display: "block" }}>Speech Pacing</span>
                  <strong style={{ fontSize: 15, color: "var(--text)", fontFamily: "'JetBrains Mono', monospace" }}>{speechStats.wpm} WPM</strong>
                  <span style={{ fontSize: 11, color: "var(--text2)", display: "block", marginTop: 2 }}>{speechStats.pacingRating}</span>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--border)", textAlign: "center" }}>
                  <span style={{ fontSize: 11.5, color: "var(--text3)", display: "block" }}>Filler Words</span>
                  <strong style={{ fontSize: 15, color: speechStats.fillerCount > 5 ? "var(--amber)" : "var(--green)", fontFamily: "'JetBrains Mono', monospace" }}>
                    {speechStats.fillerCount}
                  </strong>
                  <span style={{ fontSize: 11, color: "var(--text3)", display: "block", marginTop: 2 }}>um / like / you know</span>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--border)", textAlign: "center" }}>
                  <span style={{ fontSize: 11.5, color: "var(--text3)", display: "block" }}>Clarity Index</span>
                  <strong style={{ fontSize: 15, color: "var(--text)", fontFamily: "'JetBrains Mono', monospace" }}>{speechStats.clarityScore}%</strong>
                  <span style={{ fontSize: 11, color: "var(--text3)", display: "block", marginTop: 2 }}>Vocabulary structure</span>
                </div>
              </div>

              {speechStats.recommendations.length > 0 && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--surface-subtle)", border: "1px solid var(--border)" }}>
                  <strong style={{ fontSize: 12.5, color: "var(--text)", display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <Lightbulb size={14} color="var(--amber)" aria-hidden="true" /> Delivery Recommendations
                  </strong>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: "var(--text2)", lineHeight: 1.6 }}>
                    {speechStats.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <ProctoringAuditCard proctoringData={result?.proctoringData} />
            <ProctoringTimelineBar incidents={result?.proctoringData?.incidents || []} />
          </div>
        )}

        {/* ── ANSWERS ── */}
        {tab === "answers" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <h2 style={{ fontWeight: 700, fontSize: 16.5, color: "var(--text)", margin: 0 }}>Question-by-Question Review</h2>
              <span className="mono-tag">
                {candidateAnswers.length} / {questions.length} ANSWERED
              </span>
            </div>
            {questions.map((q, i) => (
              <AnswerCard
                key={q.id || i}
                index={i}
                question={q.question_text}
                answerText={answerMap[String(q.id)] || ""}
                score={qScores[i] ?? 0}
                critique={critiques[i] || ""}
              />
            ))}
            {questions.length === 0 && (
              <div className="crisp-card" style={{ padding: 32, textAlign: "center", color: "var(--text3)" }}>
                No questions found for this interview.
              </div>
            )}
          </div>
        )}

        {/* ── DEEP ANALYSIS ── */}
        {tab === "analysis" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div className="crisp-card" style={{ padding: 22 }}>
                <h2 style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", margin: "0 0 14px", textAlign: "center" }}>Performance Radar</h2>
                <Radar scores={[tech, comm, clar]} labels={["Technical", "Communication", "Clarity"]} />
              </div>
              <div className="crisp-card" style={{ padding: 22 }}>
                <h2 style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", margin: "0 0 16px" }}>Detailed Metrics</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {bars.map((b) => (
                    <Bar key={b.label} {...b} />
                  ))}
                </div>
              </div>
            </div>

            {qScores.length > 0 && (
              <div className="crisp-card" style={{ padding: 22 }}>
                <h2 style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", margin: "0 0 4px" }}>Score Distribution</h2>
                <p style={{ fontSize: 12.5, color: "var(--text3)", margin: "0 0 14px" }}>Click a score to inspect details</p>
                <QStrip questions={questions} scores={qScores} critiques={critiques} answers={candidateAnswers} />
              </div>
            )}

            <Sec icon={Bot} title="Detailed AI Feedback" content={result?.feedback} />
          </div>
        )}

        {/* ── SKILL GAPS ── */}
        {tab === "skills" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div className="crisp-card" style={{ padding: 22 }}>
                <h2 style={{ fontWeight: 700, fontSize: 15, color: "var(--green)", margin: "0 0 14px", display: "flex", alignItems: "center", gap: 6 }}>
                  <CheckCircle2 size={16} aria-hidden="true" /> Strong Topics
                </h2>
                {strongTopics.length > 0 ? (
                  strongTopics.map((t) => (
                    <div key={t} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--green)", flexShrink: 0 }} />
                      <span style={{ fontSize: 13.5, color: "var(--text2)" }}>{t}</span>
                    </div>
                  ))
                ) : (
                  <p style={{ fontSize: 13, color: "var(--text3)", margin: 0 }}>No strong topics identified yet.</p>
                )}
              </div>

              <div className="crisp-card" style={{ padding: 22 }}>
                <h2 style={{ fontWeight: 700, fontSize: 15, color: "var(--red)", margin: "0 0 14px", display: "flex", alignItems: "center", gap: 6 }}>
                  <AlertTriangle size={16} aria-hidden="true" /> Skill Gaps
                </h2>
                {skillGaps.length > 0 ? (
                  skillGaps.map((t) => (
                    <div key={t} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--red)", flexShrink: 0 }} />
                      <span style={{ fontSize: 13.5, color: "var(--text2)" }}>{t}</span>
                    </div>
                  ))
                ) : (
                  <p style={{ fontSize: 13, color: "var(--text3)", margin: 0 }}>No major skill gaps found.</p>
                )}
              </div>
            </div>

            <div className="crisp-card" style={{ padding: 22 }}>
              <h2 style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", margin: "0 0 16px" }}>All Skill Areas</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {bars.map(({ label, value, color }) => (
                  <div key={label}>
                    <Bar label={label} value={value} color={color} />
                    {value < 60 && (
                      <p style={{ fontSize: 12, color: "var(--text3)", margin: "5px 0 0", display: "flex", alignItems: "center", gap: 5 }}>
                        <Lightbulb size={13} aria-hidden="true" /> Focus on {label.toLowerCase()} in your next session
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginTop: 28, paddingTop: 20, borderTop: "1px solid var(--border)" }}>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="btn-press"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 16px",
              borderRadius: 10,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>

          <Link
            to="/create-interview"
            className="btn-press"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 18px",
              borderRadius: 10,
              background: "var(--forge)",
              border: "1px solid var(--border-dark)",
              color: "var(--forge-contrast)",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Start Another Interview</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
