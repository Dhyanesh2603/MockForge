import { useEffect, useState } from "react";
import NavBar from "../../components/NavBar";
import api from "../../services/api";

export default function AnalyticsDashboardPage() {
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/interviews/analytics/history", { signal: controller.signal })
      .then(({ data }) => setSessions(data.analytics.sessions))
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <NavBar />
      <main style={{ maxWidth: 800, margin: "0 auto", padding: "32px 24px" }}>
        <h1>Interview score history</h1>
        {error && <p role="alert">Could not load your interview scores. Try again later.</p>}
        {!error && !sessions && <p role="status">Loading scores…</p>}
        {sessions?.length === 0 && <p>Complete an interview to see your scores.</p>}
        {sessions?.length > 0 && (
          <table className="glass" style={{ width: "100%", textAlign: "left", padding: 20 }}>
            <thead><tr><th scope="col">Date</th><th scope="col">Role</th><th scope="col">Score</th></tr></thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.interview_id}>
                  <td>{new Date(session.created_at).toLocaleDateString()}</td>
                  <td>{session.role}</td>
                  <td>{session.overall_score} / 100</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}
