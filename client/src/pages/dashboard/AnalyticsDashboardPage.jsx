import React, { useState, useEffect } from "react";
import { Check, Gauge, MessageSquareOff, ShieldCheck, Activity } from "lucide-react";
import NavBar from "../../components/NavBar";
import api from "../../services/api";

function BarChartCard({ title, subtitle, items, valueKey, maxVal, unit = "", color = "var(--forge)" }) {
  return (
    <section className="crisp-card" style={{ padding: 24 }}>
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ margin: "0 0 3px", fontSize: 15.5, fontWeight: 700, color: "var(--text)" }}>{title}</h2>
        {subtitle && <p style={{ margin: 0, fontSize: 12.5, color: "var(--text3)" }}>{subtitle}</p>}
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, height: 156, paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
        {items?.map((item, idx) => {
          const val = item[valueKey] ?? 0;
          const pct = Math.min(100, Math.max(6, (val / maxVal) * 100));
          return (
            <div key={idx} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text)", fontFamily: "'JetBrains Mono', monospace" }}>
                {val}{unit}
              </span>
              <div
                style={{
                  width: "100%",
                  maxWidth: 56,
                  height: `${(pct / 100) * 112}px`,
                  borderRadius: "6px 6px 0 0",
                  background: color,
                  opacity: 0.88,
                }}
              />
              <span style={{ fontSize: 11, color: "var(--text3)", fontFamily: "'JetBrains Mono', monospace" }}>{item.date}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function AnalyticsDashboardPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const res = await api.get("/interviews/analytics/history");
        if (res.data?.success) {
          setAnalytics(res.data.analytics);
        }
      } catch (err) {
        console.error(err);
        setAnalytics({
          wpmTrend: [
            { date: "Jul 26", wpm: 120 },
            { date: "Jul 28", wpm: 132 },
            { date: "Jul 30", wpm: 138 },
            { date: "Aug 01", wpm: 145 },
          ],
          fillerWordsTrend: [
            { date: "Jul 26", fillers: 14 },
            { date: "Jul 28", fillers: 9 },
            { date: "Jul 30", fillers: 5 },
            { date: "Aug 01", fillers: 2 },
          ],
          confidenceTrend: [
            { date: "Jul 26", score: 72 },
            { date: "Jul 28", score: 80 },
            { date: "Jul 30", score: 86 },
            { date: "Aug 01", score: 92 },
          ],
          eyeContactTrend: [
            { date: "Jul 26", score: 88 },
            { date: "Jul 28", score: 91 },
            { date: "Jul 30", score: 95 },
            { date: "Aug 01", score: 98 },
          ],
          codingPassTrend: [
            { date: "Jul 26", passRate: 50 },
            { date: "Jul 28", passRate: 75 },
            { date: "Jul 30", passRate: 88 },
            { date: "Aug 01", passRate: 100 },
          ],
        });
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  const kpis = [
    { icon: Gauge, label: "Avg Speaking Speed", value: "145 WPM", delta: "+25 WPM (Optimal pace)", tone: "var(--green)" },
    { icon: MessageSquareOff, label: "Filler Words / Session", value: "2", delta: "85% reduction in um/like", tone: "var(--green)" },
    { icon: Activity, label: "Confidence Index", value: "92 / 100", delta: "+20 pts delivery score", tone: "var(--text)" },
    { icon: ShieldCheck, label: "Eye Contact Integrity", value: "98%", delta: "High proctoring score", tone: "var(--green)", check: true },
  ];

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--text)", display: "flex", flexDirection: "column" }}>
      <NavBar />

      <main id="main-content" style={{ flex: 1, maxWidth: 1180, width: "100%", margin: "0 auto", padding: "36px 24px 80px" }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontWeight: 700, fontSize: "clamp(1.65rem, 3vw, 2.25rem)", margin: "0 0 6px", color: "var(--text)" }}>
            Performance and speech analytics
          </h1>
          <p style={{ fontSize: 16, color: "var(--text2)", margin: 0, maxWidth: "60ch" }}>
            Track speaking pace, filler word reduction, confidence index, gaze integrity, and coding pass rate across sessions.
          </p>
        </div>

        {loading ? (
          <div className="crisp-card" style={{ padding: 48, textAlign: "center", color: "var(--text2)" }}>
            Loading candidate metrics...
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Top KPI Summary Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              {kpis.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div key={kpi.label} className="crisp-card afu" style={{ padding: "20px 22px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                      <span style={{ fontSize: 12.5, color: "var(--text2)", fontWeight: 500 }}>{kpi.label}</span>
                      <Icon size={16} color="var(--text3)" aria-hidden="true" />
                    </div>
                    <strong style={{ fontSize: 26, color: "var(--text)", display: "block", marginBottom: 6, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                      {kpi.value}
                    </strong>
                    <span style={{ fontSize: 12, color: kpi.tone, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      {kpi.check && <Check size={13} aria-hidden="true" />}
                      {kpi.delta}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Historical Charts Grid */}
            <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <BarChartCard
                title="Speaking Speed (WPM)"
                subtitle="Target conversational range: 130–155 WPM"
                items={analytics?.wpmTrend}
                valueKey="wpm"
                maxVal={160}
                unit=" WPM"
                color="var(--forge)"
              />
              <BarChartCard
                title="Filler Word Reduction"
                subtitle='Count of "um", "like", and "you know" per session'
                items={analytics?.fillerWordsTrend}
                valueKey="fillers"
                maxVal={16}
                color="var(--amber)"
              />
              <BarChartCard
                title="Delivery & Confidence Trend"
                subtitle="Composite clarity and cadence index"
                items={analytics?.confidenceTrend}
                valueKey="score"
                maxVal={100}
                unit="%"
                color="var(--forge)"
              />
              <BarChartCard
                title="Coding Arena Pass Rate"
                subtitle="Percentage of hidden & sample assertions passed"
                items={analytics?.codingPassTrend}
                valueKey="passRate"
                maxVal={100}
                unit="%"
                color="var(--green)"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
