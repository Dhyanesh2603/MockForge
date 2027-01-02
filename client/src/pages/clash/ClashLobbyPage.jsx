import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Swords, ShieldCheck, Unlock, Key, Lightbulb, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import NavBar from "../../components/NavBar";

export default function ClashLobbyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Create Room state
  const [role, setRole] = useState("Frontend Developer");
  const [techStack, setTechStack] = useState("React, JavaScript, CSS");
  const [difficulty, setDifficulty] = useState("Medium");
  const [numQuestions, setNumQuestions] = useState(3);
  const [proctored, setProctored] = useState(true);
  const [matchType, setMatchType] = useState("coding"); // "interview" | "coding"
  const [creating, setCreating] = useState(false);

  // Join Room state
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!user) return;
    setCreating(true);
    setError("");

    try {
      const token = await user.getIdToken();
      const res = await api.post(
        "/clash/create",
        { role, techStack, difficulty, numQuestions, proctored, matchType },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const roomCode = res.data.roomCode;
      navigate(`/clash/room/${roomCode}`);
    } catch (err) {
      console.error("Create Room Error:", err);
      setError(err.response?.data?.message || "Failed to create clash room.");
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!joinCode.trim() || !user) return;
    setJoining(true);
    setError("");

    const formattedCode = joinCode.trim().toUpperCase().startsWith("CLASH-")
      ? joinCode.trim().toUpperCase()
      : `CLASH-${joinCode.trim().toUpperCase()}`;

    try {
      const token = await user.getIdToken();
      const res = await api.get(`/clash/${formattedCode}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.room) {
        navigate(`/clash/room/${formattedCode}`);
      }
    } catch (err) {
      console.error("Join Room Error:", err);
      setError(err.response?.data?.message || "Invalid room code or room not found.");
    } finally {
      setJoining(false);
    }
  };

  const fieldStyle = {
    width: "100%",
    padding: "10px 13px",
    borderRadius: 10,
    background: "var(--bg2)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    fontSize: 13.5,
  };

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--text)" }}>
      <NavBar showLogout={true} />

      <main id="main-content" style={{ maxWidth: 920, margin: "0 auto", padding: "40px 24px 80px" }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontWeight: 700, fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", margin: "0 0 8px", color: "var(--text)" }}>
            1v1 interview and code clash
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 16, maxWidth: "56ch", margin: 0, lineHeight: 1.6 }}>
            Challenge a peer in a synchronized room. Both candidates receive the same challenges and are judged in parallel.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              padding: "12px 16px",
              borderRadius: 10,
              background: "var(--red-subtle)",
              border: "1px solid var(--red)",
              color: "var(--red)",
              fontSize: 13.5,
              marginBottom: 22,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: 20 }}>
          {/* Create Room Panel */}
          <section className="crisp-card" style={{ padding: 26 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "var(--bg2)",
                  border: "1px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Swords size={17} color="var(--amber)" aria-hidden="true" />
              </div>
              <div>
                <h2 style={{ fontSize: 17, fontWeight: 700, color: "var(--text)", margin: 0 }}>
                  Create a Match
                </h2>
                <p style={{ fontSize: 12.5, color: "var(--text3)", margin: 0 }}>Configure rules and share the room code</p>
              </div>
            </div>

            <form onSubmit={handleCreateRoom} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Clash Match Mode */}
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text2)", display: "block", marginBottom: 6 }}>
                  Match Format
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[
                    { id: "coding", label: "1v1 Code" },
                    { id: "interview", label: "Interview Q&A" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMatchType(opt.id)}
                      className="btn-press"
                      style={{
                        padding: "9px 12px",
                        borderRadius: 10,
                        border: matchType === opt.id ? "1px solid var(--border-dark)" : "1px solid var(--border)",
                        background: matchType === opt.id ? "var(--forge)" : "var(--bg2)",
                        color: matchType === opt.id ? "var(--forge-contrast)" : "var(--text2)",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="clash-role" style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text2)", display: "block", marginBottom: 6 }}>
                  Target Role
                </label>
                <input
                  id="clash-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  required
                  placeholder="e.g. Fullstack Engineer"
                  style={fieldStyle}
                />
              </div>

              <div>
                <label htmlFor="clash-stack" style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text2)", display: "block", marginBottom: 6 }}>
                  Tech Stack / Topics
                </label>
                <input
                  id="clash-stack"
                  type="text"
                  value={techStack}
                  onChange={(e) => setTechStack(e.target.value)}
                  required
                  placeholder="e.g. Node.js, PostgreSQL, System Design"
                  style={fieldStyle}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label htmlFor="clash-diff" style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text2)", display: "block", marginBottom: 6 }}>
                    Difficulty
                  </label>
                  <select id="clash-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} style={fieldStyle}>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="clash-count" style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text2)", display: "block", marginBottom: 6 }}>
                    Questions
                  </label>
                  <select id="clash-count" value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))} style={fieldStyle}>
                    <option value={1}>1 Question (Quick Duel)</option>
                    <option value={2}>2 Questions</option>
                    <option value={3}>3 Questions (Standard)</option>
                    <option value={4}>4 Questions</option>
                    <option value={5}>5 Questions (Extended)</option>
                    <option value={7}>7 Questions</option>
                    <option value={10}>10 Questions (Marathon)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text2)", display: "block", marginBottom: 6 }}>
                  Integrity Mode
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setProctored(true)}
                    className="btn-press"
                    style={{
                      padding: "9px 10px",
                      borderRadius: 10,
                      cursor: "pointer",
                      fontSize: 12.5,
                      fontWeight: 600,
                      border: proctored ? "1px solid var(--green)" : "1px solid var(--border)",
                      background: proctored ? "var(--green-subtle)" : "var(--bg2)",
                      color: proctored ? "var(--green)" : "var(--text2)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                    }}
                  >
                    <ShieldCheck size={14} aria-hidden="true" />
                    <span>Proctored</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProctored(false)}
                    className="btn-press"
                    style={{
                      padding: "9px 10px",
                      borderRadius: 10,
                      cursor: "pointer",
                      fontSize: 12.5,
                      fontWeight: 600,
                      border: !proctored ? "1px solid var(--border-dark)" : "1px solid var(--border)",
                      background: !proctored ? "var(--surface)" : "var(--bg2)",
                      color: !proctored ? "var(--text)" : "var(--text2)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                    }}
                  >
                    <Unlock size={14} aria-hidden="true" />
                    <span>Unproctored</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="btn-press"
                style={{
                  marginTop: 6,
                  padding: "11px 16px",
                  borderRadius: 10,
                  border: "1px solid var(--border-dark)",
                  background: "var(--forge)",
                  color: "var(--forge-contrast)",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: creating ? "not-allowed" : "pointer",
                  opacity: creating ? 0.7 : 1,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <span>{creating ? "Creating Match Room..." : "Create Clash Room"}</span>
                {!creating && <ArrowRight size={15} aria-hidden="true" />}
              </button>
            </form>
          </section>

          {/* Join Room Panel */}
          <section className="crisp-card" style={{ padding: 26, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: "var(--bg2)",
                    border: "1px solid var(--border)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Key size={17} color="var(--text)" aria-hidden="true" />
                </div>
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 700, color: "var(--text)", margin: 0 }}>
                    Join Match
                  </h2>
                  <p style={{ fontSize: 12.5, color: "var(--text3)", margin: 0 }}>Enter a friend&apos;s invite code</p>
                </div>
              </div>

              <form onSubmit={handleJoinRoom} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label htmlFor="clash-code" style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text2)", display: "block", marginBottom: 6 }}>
                    Room Code
                  </label>
                  <input
                    id="clash-code"
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    required
                    placeholder="e.g. CLASH-89A2 or 89A2"
                    style={{
                      ...fieldStyle,
                      padding: "11px 14px",
                      fontSize: 15,
                      fontFamily: "'JetBrains Mono', monospace",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={joining || !joinCode.trim()}
                  className="btn-press"
                  style={{
                    padding: "11px 16px",
                    borderRadius: 10,
                    border: "1px solid var(--border)",
                    background: "var(--bg2)",
                    color: "var(--text)",
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: joining || !joinCode.trim() ? "not-allowed" : "pointer",
                    opacity: joining || !joinCode.trim() ? 0.6 : 1,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <span>{joining ? "Joining Room..." : "Enter Room"}</span>
                  {!joining && <ArrowRight size={15} aria-hidden="true" />}
                </button>
              </form>
            </div>

            <div style={{ padding: "14px 16px", borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--border)", marginTop: 24 }}>
              <p style={{ fontSize: 12.5, color: "var(--text2)", margin: 0, lineHeight: 1.55, display: "flex", alignItems: "flex-start", gap: 8 }}>
                <Lightbulb size={15} color="var(--amber)" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  <strong style={{ color: "var(--text)" }}>How it works:</strong> Both candidates answer identical prompts simultaneously. AI evaluates technical depth, accuracy, and clarity to declare the winner.
                </span>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
