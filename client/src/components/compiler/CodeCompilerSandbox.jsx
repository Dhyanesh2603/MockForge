import { runJavaScript } from "../../utils/runJavaScript";
import { useState, useRef } from "react";

/**
 * CodeCompilerSandbox — Dynamic Multi-Language Sandbox & Custom Input Runner
 */
export default function CodeCompilerSandbox({
  initialLanguage = "javascript",
  defaultCode = "",
  onCodeChange = () => {},
  onSubmitSolution,
  verificationPending = false,
}) {
  const [language, setLanguage] = useState(initialLanguage);
  const [code, setCode] = useState(defaultCode !== undefined ? defaultCode : "");
  const [customInput, setCustomInput] = useState("");
  const [activeConsoleTab, setActiveConsoleTab] = useState("output"); // "output" | "input"
  const [output, setOutput] = useState("");
  const [testResults, setTestResults] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const textareaRef = useRef(null);

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    onCodeChange(code, newLang);
    setOutput("");
    setTestResults(null);
  };

  const handleCodeEdit = (val) => {
    setCode(val);
    onCodeChange(val, language);

    // Auto-scroll editor as user types towards bottom
    if (textareaRef.current) {
      const el = textareaRef.current;
      const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      if (isNearBottom) {
        el.scrollTop = el.scrollHeight;
      }
    }
  };

  const runCode = async () => {
    setActiveConsoleTab("output");
    setTestResults(null);
    if (!code.trim() || language !== "javascript") {
      setOutput(language === "javascript" ? "Enter some code first." : "This language supports editing only. Select JavaScript to run code.");
      return;
    }

    setIsExecuting(true);
    setOutput("Running JavaScript...");
    try {
      setOutput(await runJavaScript(code, customInput) || "Program finished without output.");
      setTestResults({ passed: true });
    } catch (error) {
      setOutput(error.message);
      setTestResults({ passed: false });
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        borderRadius: 20,
        background: "var(--bg2)",
        border: "1px solid var(--border)",
        overflow: "hidden",
        boxShadow: "0 16px 40px rgba(0,0,0,0.15)",
      }}
    >
      {/* Top Header Bar Controls */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 18px",
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--forge)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", fontFamily: "Syne, sans-serif" }}>
            Code Editor Frame
          </span>
        </div>

        {/* Compiler Selector */}
        <select
          value={language}
          onChange={(e) => handleLanguageChange(e.target.value)}
          style={{
            padding: "5px 12px",
            borderRadius: 8,
            background: "var(--bg3)",
            border: "1px solid var(--border)",
            color: "var(--accent-cyan)",
            fontSize: 12,
            fontWeight: 700,
            fontFamily: "monospace",
            outline: "none",
            cursor: "pointer",
          }}
        >
          <option value="javascript">JavaScript (ES6)</option>
          <option value="python">Python (editor only)</option>
          <option value="cpp">C++ (editor only)</option>
          <option value="java">Java (editor only)</option>
        </select>
      </div>

      {/* Code Textarea */}
      <div style={{ flex: 1, minHeight: 280, position: "relative", display: "flex", flexDirection: "column" }}>
        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => handleCodeEdit(e.target.value)}
          placeholder="Write your solution code here..."
          spellCheck={false}
          style={{
            flex: 1,
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            background: "var(--bg)",
            color: "var(--text)",
            fontFamily: "Consolas, Monaco, 'JetBrains Mono', monospace",
            fontSize: 13,
            lineHeight: 1.65,
            padding: 18,
            border: "none",
            outline: "none",
            resize: "none",
            overflowY: "auto",
          }}
        />
      </div>

      {/* Console & Custom Input Tab Controls */}
      <div
        style={{
          background: "var(--surface)",
          borderTop: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "4px 16px 0",
        }}
      >
        <div style={{ display: "flex", gap: 12 }}>
          <button
            type="button"
            onClick={() => setActiveConsoleTab("output")}
            style={{
              padding: "6px 12px",
              background: "transparent",
              border: "none",
              borderBottom: activeConsoleTab === "output" ? "2px solid var(--forge)" : "2px solid transparent",
              color: activeConsoleTab === "output" ? "var(--forge)" : "var(--text3)",
              fontSize: 11,
              fontWeight: 700,
              fontFamily: "monospace",
              cursor: "pointer",
            }}
          >
            Console Output
          </button>

          <button
            type="button"
            onClick={() => setActiveConsoleTab("input")}
            style={{
              padding: "6px 12px",
              background: "transparent",
              border: "none",
              borderBottom: activeConsoleTab === "input" ? "2px solid var(--accent-cyan)" : "2px solid transparent",
              color: activeConsoleTab === "input" ? "var(--accent-cyan)" : "var(--text3)",
              fontSize: 11,
              fontWeight: 700,
              fontFamily: "monospace",
              cursor: "pointer",
            }}
          >
            Custom Input (stdin)
          </button>
        </div>

        {testResults && (
          <span style={{ color: testResults.passed ? "var(--green)" : "var(--red)", fontWeight: 800, fontSize: 10, fontFamily: "monospace" }}>
            {testResults.passed ? "EXECUTED" : "ERROR"}
          </span>
        )}
      </div>

      {/* Output Console / Custom Input Box */}
      <div
        style={{
          height: 120,
          background: "var(--bg3)",
          borderTop: "1px solid var(--border)",
          padding: 12,
          overflowY: "auto",
          fontFamily: "monospace",
          fontSize: 12,
        }}
      >
        {activeConsoleTab === "output" ? (
          <pre style={{ margin: 0, color: "var(--text2)", whiteSpace: "pre-wrap" }}>
            {output || "// Click Run Code to test compilation and output..."}
          </pre>
        ) : (
          <textarea
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Type custom test input here (e.g. 5, hello, [1, 2, 3])..."
            style={{
              width: "100%",
              height: "100%",
              boxSizing: "border-box",
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text)",
              fontFamily: "monospace",
              fontSize: 12,
              resize: "none",
            }}
          />
        )}
      </div>

      {/* Bottom Frame Bar Action Controls */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 10,
          padding: "10px 18px",
          background: "var(--surface)",
          borderTop: "1px solid var(--border)",
        }}
      >
        <button
          type="button"
          onClick={runCode}
          disabled={isExecuting}
          className="btn-press"
          style={{
            padding: "8px 18px",
            borderRadius: 10,
            background: "linear-gradient(135deg, #0ba5ec, #0284c7)",
            border: "none",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            cursor: isExecuting ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          {isExecuting ? "Executing..." : "Run Code"}
        </button>

        {onSubmitSolution && <button
          type="button"
          onClick={() => onSubmitSolution(code, language)}
          disabled={verificationPending || language !== "javascript"}
          className="bg-forge-gradient btn-press"
          style={{
            padding: "8px 22px",
            borderRadius: 10,
            border: "none",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(99,102,241,0.35)",
          }}
        >
          Submit Code
        </button>}
      </div>
    </div>
  );
}
