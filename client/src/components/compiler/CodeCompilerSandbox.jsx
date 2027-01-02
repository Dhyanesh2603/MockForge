import React, { useState, useRef, useEffect } from "react";
import api from "../../services/api";

export const STARTER_TEMPLATES = {
  python: `import sys
import math
import collections
import heapq
import itertools
import bisect
from typing import List, Dict, Set, Optional

def solve():
    # Read standard input
    input_text = sys.stdin.read().strip()
    if not input_text:
        return

    # Write your solution logic here
    print(input_text[::-1])

if __name__ == '__main__':
    solve()
`,
  cpp: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <unordered_map>
#include <unordered_set>
#include <queue>
#include <stack>
#include <cmath>

using namespace std;

string reverseString(string s) {
    reverse(s.begin(), s.end());
    return s;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    string input;
    if (cin >> input) {
        cout << reverseString(input) << endl;
    } else {
        cout << "Hello, World!" << endl;
    }

    return 0;
}
`,
  java: `import java.util.*;
import java.io.*;

public class Solution {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        if (scanner.hasNextLine()) {
            String line = scanner.nextLine();
            StringBuilder sb = new StringBuilder(line);
            System.out.println(sb.reverse().toString());
        } else {
            System.out.println("Java Solution Ready");
        }
    }
}
`,
  javascript: `const fs = require('fs');

function solve() {
    const input = fs.readFileSync(0, 'utf-8').trim();
    if (input) {
        console.log(input.split('').reverse().join(''));
    } else {
        console.log("JavaScript Solution Ready");
    }
}

solve();
`,
};

export default function CodeCompilerSandbox({
  initialLanguage = "javascript",
  defaultCode = "",
  onCodeChange = () => {},
  onSubmitSolution = () => {},
}) {
  const normInitLang = (initialLanguage || "javascript").toLowerCase();
  const initKey = normInitLang.includes("python")
    ? "python"
    : normInitLang.includes("cpp") || normInitLang.includes("c++")
    ? "cpp"
    : normInitLang.includes("java")
    ? "java"
    : "javascript";

  const [language, setLanguage] = useState(initKey);
  const [code, setCode] = useState(defaultCode || STARTER_TEMPLATES[initKey] || "");
  const [customInput, setCustomInput] = useState("Hello");
  const [activeConsoleTab, setActiveConsoleTab] = useState("output"); // "output" | "input"
  const [output, setOutput] = useState("");
  const [executionMeta, setExecutionMeta] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const textareaRef = useRef(null);
  const gutterRef = useRef(null);

  // Sync external code change when switching questions
  useEffect(() => {
    if (defaultCode !== undefined && defaultCode !== "") {
      setCode(defaultCode);
    } else {
      setCode(STARTER_TEMPLATES[language] || "");
    }
  }, [defaultCode]);

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    const newStarter = STARTER_TEMPLATES[newLang] || "";
    // If current code was empty or default starter of another lang, replace with new starter
    const isDefault = Object.values(STARTER_TEMPLATES).some((t) => t.trim() === code.trim()) || !code.trim();
    const nextCode = isDefault ? newStarter : code;
    setCode(nextCode);
    onCodeChange(nextCode, newLang);
    setOutput("");
    setExecutionMeta(null);
  };

  const handleCodeEdit = (val) => {
    setCode(val);
    onCodeChange(val, language);
  };

  // Synchronize Line Numbers Gutter Scroll
  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  // Keyboard Shortcuts: Tab (4 spaces), Auto-indent on Enter, Auto-closing pairs
  const handleKeyDown = (e) => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const val = el.value;

    // 1. Tab key — Insert 4 spaces
    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) {
        // Shift+Tab: Unindent
        const lineStart = val.lastIndexOf("\n", start - 1) + 1;
        if (val.substring(lineStart, lineStart + 4) === "    ") {
          const updated = val.substring(0, lineStart) + val.substring(lineStart + 4);
          handleCodeEdit(updated);
          setTimeout(() => {
            el.selectionStart = el.selectionEnd = Math.max(lineStart, start - 4);
          }, 0);
        }
      } else {
        // Tab: Insert 4 spaces
        const updated = val.substring(0, start) + "    " + val.substring(end);
        handleCodeEdit(updated);
        setTimeout(() => {
          el.selectionStart = el.selectionEnd = start + 4;
        }, 0);
      }
      return;
    }

    // 2. Enter key — Smart indentation for Python (after :) and C++/Java/JS (after {)
    if (e.key === "Enter") {
      e.preventDefault();
      const lineStart = val.lastIndexOf("\n", start - 1) + 1;
      const currentLine = val.substring(lineStart, start);
      const indentMatch = currentLine.match(/^\s*/);
      let indent = indentMatch ? indentMatch[0] : "";

      const prevChar = val[start - 1] || "";
      const nextChar = val[end] || "";

      // If user presses enter inside { | }
      if ((prevChar === "{" && nextChar === "}") || (prevChar === "(" && nextChar === ")") || (prevChar === "[" && nextChar === "]")) {
        const updated = val.substring(0, start) + "\n" + indent + "    \n" + indent + val.substring(end);
        handleCodeEdit(updated);
        setTimeout(() => {
          el.selectionStart = el.selectionEnd = start + 1 + indent.length + 4;
        }, 0);
        return;
      }

      // Check if current line ends with ':' (Python) or '{' (C++/Java/JS)
      const trimmed = currentLine.trimEnd();
      if (trimmed.endsWith(":") || trimmed.endsWith("{")) {
        indent += "    ";
      }

      const updated = val.substring(0, start) + "\n" + indent + val.substring(end);
      handleCodeEdit(updated);
      setTimeout(() => {
        el.selectionStart = el.selectionEnd = start + 1 + indent.length;
      }, 0);
      return;
    }

    // 3. Auto-closing pairs: (), [], {}, "", '', ``
    const pairs = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "`": "`" };
    if (pairs[e.key]) {
      e.preventDefault();
      const closeChar = pairs[e.key];
      const selected = val.substring(start, end);
      const updated = val.substring(0, start) + e.key + selected + closeChar + val.substring(end);
      handleCodeEdit(updated);
      setTimeout(() => {
        el.selectionStart = start + 1;
        el.selectionEnd = end + 1;
      }, 0);
      return;
    }

    // 4. Skip over closing bracket if typed
    if ([")", "]", "}", '"', "'", "`"].includes(e.key) && val[start] === e.key && start === end) {
      e.preventDefault();
      el.selectionStart = el.selectionEnd = start + 1;
      return;
    }

    // 5. Backspace removing matching pair
    if (e.key === "Backspace" && start === end && start > 0) {
      const charBefore = val[start - 1];
      const charAfter = val[start];
      if (pairs[charBefore] && pairs[charBefore] === charAfter) {
        e.preventDefault();
        const updated = val.substring(0, start - 1) + val.substring(start + 1);
        handleCodeEdit(updated);
        setTimeout(() => {
          el.selectionStart = el.selectionEnd = start - 1;
        }, 0);
      }
    }
  };

  // Real Sandbox Execution Engine (Native Clang++ / Python 3 / OpenJDK / Node.js)
  const runCode = async () => {
    setIsExecuting(true);
    setActiveConsoleTab("output");
    setOutput("Compiling & executing in isolated sandbox...");
    setExecutionMeta(null);

    const startTime = Date.now();

    try {
      const cleanCode = (code || "").trim();
      if (!cleanCode) {
        setOutput("[Notice]: Code editor is empty. Enter code to execute.");
        setExecutionMeta({ status: "EMPTY", timeMs: 0 });
        setIsExecuting(false);
        return;
      }

      const res = await api.post("/interviews/coding/execute", {
        language,
        code: cleanCode,
        stdin: customInput,
        timeoutMs: 7000,
      });

      const data = res.data;
      const durationMs = data.executionTimeMs || Date.now() - startTime;

      if (data.status === "COMPILATION_ERROR") {
        setOutput(`[Compilation Error]:\n${data.stderr || data.stdout}`);
        setExecutionMeta({ status: "COMPILATION_ERROR", timeMs: durationMs, exitCode: data.exitCode });
      } else if (data.status === "TIME_LIMIT_EXCEEDED") {
        setOutput(`[Time Limit Exceeded]: Process exceeded maximum execution time.\n${data.stderr || ""}`);
        setExecutionMeta({ status: "TIME_LIMIT_EXCEEDED", timeMs: durationMs, exitCode: 124 });
      } else if (!data.success || data.status === "RUNTIME_ERROR") {
        const out = data.stdout ? `Standard Output:\n${data.stdout}\n\n` : "";
        const err = data.stderr ? `Runtime Error / Traceback:\n${data.stderr}` : "Exited with non-zero code.";
        setOutput(`${out}${err}`);
        setExecutionMeta({ status: "RUNTIME_ERROR", timeMs: durationMs, exitCode: data.exitCode });
      } else {
        const resultOut = data.stdout || "[Process exited cleanly with no stdout]";
        setOutput(resultOut);
        setExecutionMeta({ status: "SUCCESS", timeMs: durationMs, exitCode: 0 });
      }
    } catch (err) {
      console.error("Execution error:", err);
      const errMsg = err.response?.data?.error || err.message || "Failed to contact code execution server.";
      setOutput(`[Execution Exception]: ${errMsg}`);
      setExecutionMeta({ status: "ERROR", timeMs: Date.now() - startTime, exitCode: 1 });
    } finally {
      setIsExecuting(false);
    }
  };

  const lineCount = Math.max(1, (code || "").split("\n").length);
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        borderRadius: 14,
        background: "var(--bg)",
        border: "1px solid var(--border)",
        overflow: "hidden",
        boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
      }}
    >
      {/* Top Header Bar Controls */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 16px",
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              color: "var(--text)",
            }}
          >
            <span style={{ fontFamily: "monospace", color: "var(--text3)" }}>&lt;/&gt;</span>
            <span>Solution Editor</span>
          </div>

          <span style={{ fontSize: 11, color: "var(--text3)", fontFamily: "monospace" }}>
            {lineCount} {lineCount === 1 ? "line" : "lines"}
          </span>
        </div>

        {/* Actions: Reset Starter Template + Compiler Selector */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            title="Reset to clean template with standard imports"
            onClick={() => handleLanguageChange(language)}
            className="btn-press"
            style={{
              padding: "4px 10px",
              borderRadius: 8,
              background: "var(--bg2)",
              border: "1px solid var(--border)",
              color: "var(--text2)",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reset Template
          </button>

          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            style={{
              padding: "5px 12px",
              borderRadius: 8,
              background: "var(--bg2)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              fontSize: 12,
              fontWeight: 600,
              fontFamily: "monospace",
              outline: "none",
              cursor: "pointer",
            }}
          >
            <option value="python">Python 3.13</option>
            <option value="cpp">C++ 20 (Clang / GCC)</option>
            <option value="java">Java 21 (OpenJDK)</option>
            <option value="javascript">JavaScript (Node.js)</option>
          </select>
        </div>
      </div>

      {/* Editor Frame with Line Numbers Gutter */}
      <div
        style={{
          flex: 1,
          minHeight: 280,
          position: "relative",
          display: "flex",
          background: "var(--bg)",
          overflow: "hidden",
        }}
      >
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          style={{
            width: 48,
            padding: "16px 8px 16px 0",
            boxSizing: "border-box",
            background: "var(--surface)",
            borderRight: "1px solid var(--border)",
            color: "var(--text3)",
            fontFamily: "'JetBrains Mono', Consolas, Monaco, monospace",
            fontSize: 13,
            lineHeight: "22px",
            textAlign: "right",
            userSelect: "none",
            overflow: "hidden",
          }}
        >
          {lineNumbers.map((num) => (
            <div key={num} style={{ height: 22 }}>
              {num}
            </div>
          ))}
        </div>

        {/* Code Input Textarea */}
        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => handleCodeEdit(e.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={handleScroll}
          placeholder="Write your solution code here..."
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          style={{
            flex: 1,
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            background: "transparent",
            color: "var(--text)",
            fontFamily: "'JetBrains Mono', Consolas, Monaco, monospace",
            fontSize: 13,
            lineHeight: "22px",
            padding: "16px 18px",
            border: "none",
            outline: "none",
            resize: "none",
            overflowY: "auto",
            whiteSpace: "pre",
            tabSize: 4,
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
          padding: "2px 14px 0",
        }}
      >
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={() => setActiveConsoleTab("output")}
            style={{
              padding: "6px 12px",
              background: "transparent",
              border: "none",
              borderBottom: activeConsoleTab === "output" ? "2px solid var(--text)" : "2px solid transparent",
              color: activeConsoleTab === "output" ? "var(--text)" : "var(--text3)",
              fontSize: 12,
              fontWeight: 600,
              fontFamily: "monospace",
              cursor: "pointer",
            }}
          >
            Terminal Output
          </button>

          <button
            type="button"
            onClick={() => setActiveConsoleTab("input")}
            style={{
              padding: "6px 12px",
              background: "transparent",
              border: "none",
              borderBottom: activeConsoleTab === "input" ? "2px solid var(--text)" : "2px solid transparent",
              color: activeConsoleTab === "input" ? "var(--text)" : "var(--text3)",
              fontSize: 12,
              fontWeight: 600,
              fontFamily: "monospace",
              cursor: "pointer",
            }}
          >
            Custom Stdin
          </button>
        </div>

        {/* Execution Metadata Pill */}
        {executionMeta && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontFamily: "monospace" }}>
            <span
              style={{
                padding: "2px 8px",
                borderRadius: 6,
                fontWeight: 700,
                background:
                  executionMeta.status === "SUCCESS"
                    ? "var(--green-subtle)"
                    : executionMeta.status === "TIME_LIMIT_EXCEEDED"
                    ? "var(--amber-subtle)"
                    : "var(--red-subtle)",
                color:
                  executionMeta.status === "SUCCESS"
                    ? "var(--green)"
                    : executionMeta.status === "TIME_LIMIT_EXCEEDED"
                    ? "var(--amber)"
                    : "var(--red)",
              }}
            >
              {executionMeta.status === "SUCCESS"
                ? `EXIT 0 (${executionMeta.timeMs}ms)`
                : executionMeta.status === "COMPILATION_ERROR"
                ? "COMPILATION ERROR"
                : executionMeta.status === "TIME_LIMIT_EXCEEDED"
                ? "TIME LIMIT"
                : `ERROR (EXIT ${executionMeta.exitCode ?? 1})`}
            </span>
          </div>
        )}
      </div>

      {/* Output Console / Stdin Box */}
      <div
        style={{
          height: 130,
          background: "var(--bg2)",
          borderTop: "1px solid var(--border)",
          padding: 12,
          overflowY: "auto",
          fontFamily: "'JetBrains Mono', Consolas, Monaco, monospace",
          fontSize: 12,
          lineHeight: 1.5,
        }}
      >
        {activeConsoleTab === "output" ? (
          <pre style={{ margin: 0, color: "var(--text)", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
            {output || "// Click 'Run Code' to execute against native sandbox compiler..."}
          </pre>
        ) : (
          <textarea
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Pass custom standard input (stdin) lines here..."
            style={{
              width: "100%",
              height: "100%",
              boxSizing: "border-box",
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text)",
              fontFamily: "'JetBrains Mono', Consolas, Monaco, monospace",
              fontSize: 12,
              resize: "none",
            }}
          />
        )}
      </div>

      {/* Bottom Action Controls */}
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
            padding: "8px 20px",
            borderRadius: 10,
            background: "var(--bg2)",
            border: "1px solid var(--border)",
            color: "var(--text)",
            fontSize: 13,
            fontWeight: 600,
            cursor: isExecuting ? "not-allowed" : "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          {isExecuting ? (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="asp">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" />
              </svg>
              <span>Running...</span>
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>Run Code</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSubmitSolution(code, language)}
          className="btn-press"
          style={{
            padding: "8px 22px",
            borderRadius: 10,
            border: "none",
            background: "var(--text)",
            color: "var(--bg)",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span>Submit Solution</span>
        </button>
      </div>
    </div>
  );
}
