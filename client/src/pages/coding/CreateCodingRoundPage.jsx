import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Code2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import NavBar from "../../components/NavBar";

const SUGGESTED_TOPICS = [
  { id: "arrays", name: "Arrays & Hashing", desc: "Two Sum, Anagrams, Subarray Sum" },
  { id: "dp", name: "Dynamic Programming", desc: "Climbing Stairs, Coin Change, Knapsack" },
  { id: "pointers", name: "Two Pointers & Sliding Window", desc: "Container With Most Water, Substrings" },
  { id: "trees", name: "Trees & Graphs", desc: "Binary Tree Traversal, BFS/DFS, Invert Tree" },
  { id: "strings", name: "String Manipulation", desc: "Reverse Words, Palindromes, Matching" },
  { id: "system", name: "System Logic & Algorithms", desc: "LRU Cache, Rate Limiter, Binary Search" },
];

const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const QUESTION_COUNTS = [1, 3, 5];

export default function CreateCodingRoundPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [customTopic, setCustomTopic] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("arrays");
  const [difficulty, setDifficulty] = useState("Medium");
  const [numQuestions, setNumQuestions] = useState(3);
  const [language, setLanguage] = useState("python");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeTopic = customTopic.trim() || selectedTopic;

  const handleStartCoding = async () => {
    setLoading(true);
    setError("");

    try {
      let challenges = [];

      try {
        const headers = {};
        if (user) {
          const token = await user.getIdToken();
          headers.Authorization = `Bearer ${token}`;
        }
        const res = await api.post(
          "/interviews/coding/generate",
          {
            topic: activeTopic,
            difficulty,
            numQuestions: Number(numQuestions),
          },
          { headers }
        );
        if (res.data?.challenges) {
          challenges = res.data.challenges;
        }
      } catch (apiErr) {
        console.warn("AI generation API fallback:", apiErr);
      }

      const roundId = "code-" + Date.now().toString(36);
      navigate(`/coding/${roundId}`, {
        state: {
          topic: activeTopic,
          difficulty,
          numQuestions: Number(numQuestions),
          language,
          challenges,
        },
      });
    } catch (err) {
      console.error(err);
      setError("Failed to generate coding round. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--text)" }}>
      <NavBar />

      <main id="main-content" style={{ maxWidth: 780, margin: "0 auto", padding: "36px 24px 80px" }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.35rem)", fontWeight: 700, margin: "0 0 8px", color: "var(--text)" }}>
            Configure coding practice round
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 16, margin: 0, lineHeight: 1.6, maxWidth: "60ch" }}>
            Pick a topic or enter your own. Your code runs in a native Python, C++ 20, Java 21, or Node.js sandbox with test verification.
          </p>
        </div>

        <div className="workbench-panel" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 24 }}>
          <div>
            <label htmlFor="coding-custom-topic" style={{ display: "block", fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
              Custom topic or problem type
            </label>
            <input
              id="coding-custom-topic"
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="e.g. Sliding Window, Binary Search Tree, Trie, Dynamic Programming..."
              style={{
                width: "100%",
                minHeight: 44,
                borderRadius: 10,
                border: "1px solid var(--border)",
                background: "var(--bg2)",
                color: "var(--text)",
                padding: "10px 14px",
                fontSize: 16,
              }}
            />
          </div>

          {!customTopic.trim() && (
            <div>
              <span style={{ display: "block", fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 10 }}>
                Or choose a domain
              </span>
              <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {SUGGESTED_TOPICS.map((t) => {
                  const active = selectedTopic === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTopic(t.id)}
                      className="btn-press"
                      style={{
                        textAlign: "left",
                        padding: "14px 16px",
                        borderRadius: 10,
                        cursor: "pointer",
                        border: active ? "1.5px solid var(--border-dark)" : "1px solid var(--border)",
                        background: active ? "var(--bg2)" : "var(--surface)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{t.name}</span>
                        {active && (
                          <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--text)" }} />
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: 14, color: "var(--text3)" }}>{t.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Connected Segmented Controls for Difficulty, Questions, Language */}
          <div>
            <span style={{ display: "block", fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
              Target difficulty
            </span>
            <div role="radiogroup" aria-label="Target difficulty" style={{ display: "flex", gap: 4, padding: 4, borderRadius: 12, background: "var(--bg2)", border: "1px solid var(--border)" }}>
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={difficulty === d}
                  onClick={() => setDifficulty(d)}
                  className="btn-press"
                  style={{
                    flex: 1,
                    minHeight: 40,
                    borderRadius: 8,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: "pointer",
                    border: difficulty === d ? "1px solid var(--border-dark)" : "1px solid transparent",
                    background: difficulty === d ? "var(--forge)" : "transparent",
                    color: difficulty === d ? "var(--forge-contrast)" : "var(--text2)",
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-stack-mobile" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <span style={{ display: "block", fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                Number of challenges
              </span>
              <div role="radiogroup" aria-label="Number of challenges" style={{ display: "flex", gap: 4, padding: 4, borderRadius: 12, background: "var(--bg2)", border: "1px solid var(--border)" }}>
                {QUESTION_COUNTS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={numQuestions === n}
                    onClick={() => setNumQuestions(n)}
                    className="btn-press tabular-nums"
                    style={{
                      flex: 1,
                      minHeight: 40,
                      borderRadius: 8,
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: "pointer",
                      border: numQuestions === n ? "1px solid var(--border-dark)" : "1px solid transparent",
                      background: numQuestions === n ? "var(--forge)" : "transparent",
                      color: numQuestions === n ? "var(--forge-contrast)" : "var(--text2)",
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="coding-lang" style={{ display: "block", fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                Primary language
              </label>
              <select
                id="coding-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={{
                  width: "100%",
                  minHeight: 48,
                  padding: "0 14px",
                  borderRadius: 10,
                  background: "var(--bg2)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                  fontSize: 16,
                  cursor: "pointer",
                }}
              >
                <option value="python">Python 3</option>
                <option value="cpp">C++ 20 (Clang / GCC)</option>
                <option value="c">C 17 (Clang / GCC)</option>
                <option value="java">Java 21 (OpenJDK)</option>
                <option value="javascript">JavaScript (Node.js)</option>
                <option value="typescript">TypeScript (Node.js)</option>
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" style={{ color: "var(--red)", fontSize: 14, margin: 0 }}>
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleStartCoding}
            disabled={loading}
            className="btn-press"
            style={{
              width: "100%",
              minHeight: 48,
              padding: "0 18px",
              borderRadius: 10,
              border: "1px solid var(--border-dark)",
              background: "var(--forge)",
              color: "var(--forge-contrast)",
              fontSize: 14,
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <span>Generating challenge suites...</span>
            ) : (
              <>
                <Code2 size={16} aria-hidden="true" />
                <span>Launch coding arena</span>
                <ArrowRight size={16} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </main>
    </div>
  );
}
