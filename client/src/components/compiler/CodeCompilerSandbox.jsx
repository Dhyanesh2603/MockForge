import React, { useState, useEffect, useRef, useCallback } from "react";
import Editor from "@monaco-editor/react";
import { Play, Send, RotateCcw, Copy, Check, Minus, Plus, Terminal } from "lucide-react";
import api from "../../services/api";
import { useTheme } from "../../context/ThemeContext";

export const LANGUAGE_OPTIONS = [
  { id: "python", label: "Python 3", monaco: "python", file: "solution.py" },
  { id: "cpp", label: "C++ 20", monaco: "cpp", file: "solution.cpp" },
  { id: "c", label: "C 17", monaco: "c", file: "solution.c" },
  { id: "java", label: "Java 21", monaco: "java", file: "Solution.java" },
  { id: "javascript", label: "JavaScript (Node)", monaco: "javascript", file: "solution.js" },
  { id: "typescript", label: "TypeScript (Node)", monaco: "typescript", file: "solution.ts" },
];

export const STARTER_TEMPLATES = {
  python: `import sys
from typing import List, Dict, Optional

def solve() -> None:
    data = sys.stdin.read().strip()
    if not data:
        print("Ready")
        return

    # Write your solution below
    print(data[::-1])

if __name__ == "__main__":
    solve()
`,
  cpp: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <unordered_map>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string input;
    if (getline(cin, input) && !input.empty()) {
        reverse(input.begin(), input.end());
        cout << input << "\\n";
    } else {
        cout << "Ready\\n";
    }
    return 0;
}
`,
  c: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buf[1024];
    if (fgets(buf, sizeof(buf), stdin) != NULL) {
        size_t len = strcspn(buf, "\\r\\n");
        buf[len] = '\\0';
        for (size_t i = 0; i < len / 2; i++) {
            char tmp = buf[i];
            buf[i] = buf[len - 1 - i];
            buf[len - 1 - i] = tmp;
        }
        printf("%s\\n", buf);
    } else {
        printf("Ready\\n");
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
            System.out.println(new StringBuilder(line).reverse().toString());
        } else {
            System.out.println("Ready");
        }
    }
}
`,
  javascript: `const fs = require("fs");

function solve() {
  const input = fs.readFileSync(0, "utf-8").trim();
  if (!input) {
    console.log("Ready");
    return;
  }
  console.log(input.split("").reverse().join(""));
}

solve();
`,
  typescript: `import fs from "node:fs";

function solve(input: string): string {
  return input.split("").reverse().join("");
}

const raw = fs.readFileSync(0, "utf-8").trim();
console.log(raw ? solve(raw) : "Ready");
`,
};

const normalizeLangKey = (raw) => {
  const l = (raw || "python").toLowerCase().trim();
  if (l.includes("python") || l === "py") return "python";
  if (l.includes("cpp") || l.includes("c++")) return "cpp";
  if (l === "c" || l === "c17" || l === "c11") return "c";
  if (l.includes("java") && !l.includes("script")) return "java";
  if (l.includes("typescript") || l === "ts") return "typescript";
  return "javascript";
};

export default function CodeCompilerSandbox({
  initialLanguage = "python",
  defaultCode = "",
  onCodeChange = () => {},
  onSubmitSolution = () => {},
}) {
  const { dark } = useTheme();
  const initKey = normalizeLangKey(initialLanguage);

  const [language, setLanguage] = useState(initKey);
  const [code, setCode] = useState(defaultCode || STARTER_TEMPLATES[initKey]);
  const [customInput, setCustomInput] = useState("Hello");
  const [activeConsoleTab, setActiveConsoleTab] = useState("output");
  const [output, setOutput] = useState("");
  const [executionMeta, setExecutionMeta] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [copied, setCopied] = useState(false);

  const runCodeRef = useRef(null);

  useEffect(() => {
    if (defaultCode !== undefined && defaultCode !== "") {
      setCode(defaultCode);
    } else {
      setCode(STARTER_TEMPLATES[language] || "");
    }
  }, [defaultCode]);

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    const starter = STARTER_TEMPLATES[newLang] || "";
    const isDefault =
      Object.values(STARTER_TEMPLATES).some((t) => t.trim() === (code || "").trim()) ||
      !(code || "").trim();
    const nextCode = isDefault ? starter : starter;
    setCode(nextCode);
    onCodeChange(nextCode, newLang);
    setOutput("");
    setExecutionMeta(null);
  };

  const handleCodeEdit = (val) => {
    const next = val ?? "";
    setCode(next);
    onCodeChange(next, language);
  };

  const handleReset = () => {
    const starter = STARTER_TEMPLATES[language] || "";
    setCode(starter);
    onCodeChange(starter, language);
    setOutput("");
    setExecutionMeta(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const runCode = useCallback(async () => {
    setIsExecuting(true);
    setActiveConsoleTab("output");
    setOutput("Compiling and executing in isolated sandbox...");
    setExecutionMeta(null);

    const startTime = Date.now();
    try {
      const cleanCode = (code || "").trim();
      if (!cleanCode) {
        setOutput("Editor is empty. Write code before running.");
        setExecutionMeta({ status: "EMPTY", timeMs: 0 });
        return;
      }

      const res = await api.post("/interviews/coding/execute", {
        language,
        code: cleanCode,
        stdin: customInput,
        timeoutMs: 7000,
      });

      const data = res.data;
      const durationMs = data.executionTimeMs ?? Date.now() - startTime;

      if (data.status === "COMPILATION_ERROR") {
        setOutput(data.stderr || data.stdout || "Compilation failed.");
        setExecutionMeta({ status: "COMPILATION_ERROR", timeMs: durationMs, exitCode: data.exitCode });
      } else if (data.status === "TIME_LIMIT_EXCEEDED") {
        setOutput(data.stderr || "Time limit exceeded.");
        setExecutionMeta({ status: "TIME_LIMIT_EXCEEDED", timeMs: durationMs, exitCode: 124 });
      } else if (!data.success || data.status === "RUNTIME_ERROR") {
        const parts = [];
        if (data.stdout) parts.push(`stdout:\n${data.stdout}`);
        if (data.stderr) parts.push(`stderr:\n${data.stderr}`);
        setOutput(parts.join("\n\n") || "Process exited with a non-zero exit code.");
        setExecutionMeta({ status: "RUNTIME_ERROR", timeMs: durationMs, exitCode: data.exitCode });
      } else {
        setOutput(data.stdout || "[Clean exit 0 — no standard output]");
        setExecutionMeta({ status: "SUCCESS", timeMs: durationMs, exitCode: 0 });
      }
    } catch (err) {
      const errMsg = err.response?.data?.error || err.message || "Could not reach execution sandbox.";
      setOutput(errMsg);
      setExecutionMeta({ status: "ERROR", timeMs: Date.now() - startTime, exitCode: 1 });
    } finally {
      setIsExecuting(false);
    }
  }, [code, customInput, language]);

  runCodeRef.current = runCode;

  const handleEditorMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      runCodeRef.current?.();
    });
  };

  const activeLangMeta = LANGUAGE_OPTIONS.find((l) => l.id === language) || LANGUAGE_OPTIONS[0];

  const statusColor =
    executionMeta?.status === "SUCCESS"
      ? "var(--green)"
      : executionMeta?.status === "COMPILATION_ERROR" || executionMeta?.status === "RUNTIME_ERROR" || executionMeta?.status === "ERROR"
      ? "var(--red)"
      : executionMeta?.status === "TIME_LIMIT_EXCEEDED"
      ? "var(--amber)"
      : "var(--text3)";

  const statusLabel =
    executionMeta?.status === "SUCCESS"
      ? "Executed"
      : executionMeta?.status === "COMPILATION_ERROR"
      ? "Compile error"
      : executionMeta?.status === "RUNTIME_ERROR"
      ? "Runtime error"
      : executionMeta?.status === "TIME_LIMIT_EXCEEDED"
      ? "Time limit exceeded"
      : executionMeta?.status === "ERROR"
      ? "Sandbox error"
      : "";

  return (
    <div
      className="workbench-panel"
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* ── IDE TOP TOOLBAR ── */}
      <div
        style={{
          padding: "8px 14px",
          borderBottom: "1px solid var(--border)",
          background: "var(--surface-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <select
            aria-label="Select programming language"
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            style={{
              minHeight: 34,
              padding: "0 10px",
              borderRadius: 8,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 12.5,
              color: "var(--text3)",
            }}
          >
            {activeLangMeta.file}
          </span>
        </div>

        {/* Utility Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              border: "1px solid var(--border)",
              borderRadius: 8,
              background: "var(--surface)",
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(12, s - 1))}
              aria-label="Decrease editor font size"
              title="Decrease font size"
              style={{
                width: 30,
                height: 30,
                border: "none",
                background: "transparent",
                color: "var(--text2)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Minus size={13} aria-hidden="true" />
            </button>
            <span className="tabular-nums" style={{ fontSize: 12, color: "var(--text2)", padding: "0 4px" }}>
              {fontSize}px
            </span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(20, s + 1))}
              aria-label="Increase editor font size"
              title="Increase font size"
              style={{
                width: 30,
                height: 30,
                border: "none",
                background: "transparent",
                color: "var(--text2)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Plus size={13} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="btn-press"
            aria-label="Copy code"
            title="Copy code"
            style={{
              height: 32,
              padding: "0 10px",
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              color: copied ? "var(--green)" : "var(--text2)",
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="btn-press"
            aria-label="Reset starter code"
            title="Reset to starter template"
            style={{
              height: 32,
              padding: "0 10px",
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              color: "var(--text2)",
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* ── MONACO CODE EDITOR ── */}
      <div style={{ flex: 1, minHeight: 340, position: "relative" }}>
        <div style={{ position: "absolute", inset: 0 }}>
          <Editor
            height="100%"
            language={activeLangMeta.monaco}
            theme={dark ? "vs-dark" : "vs"}
            value={code}
            onChange={handleCodeEdit}
            onMount={handleEditorMount}
            options={{
              fontSize,
              fontFamily: "'JetBrains Mono', Consolas, 'Courier New', monospace",
              fontLigatures: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 4,
              insertSpaces: true,
              autoIndent: "full",
              formatOnPaste: true,
              bracketPairColorization: { enabled: true },
              padding: { top: 14, bottom: 14 },
              lineNumbersMinChars: 3,
              renderLineHighlight: "line",
              smoothScrolling: true,
              cursorBlinking: "smooth",
              wordWrap: "off",
            }}
          />
        </div>
      </div>

      {/* ── CONSOLE PANEL (Output & Custom stdin) ── */}
      <div
        style={{
          height: 210,
          borderTop: "1px solid var(--border)",
          background: "var(--surface-subtle)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Console Tabs + Action Buttons */}
        <div
          style={{
            padding: "8px 14px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <button
              type="button"
              onClick={() => setActiveConsoleTab("output")}
              style={{
                padding: "5px 12px",
                borderRadius: 7,
                border: activeConsoleTab === "output" ? "1px solid var(--border)" : "1px solid transparent",
                background: activeConsoleTab === "output" ? "var(--surface)" : "transparent",
                color: activeConsoleTab === "output" ? "var(--text)" : "var(--text3)",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Terminal size={13} aria-hidden="true" />
              <span>Output</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveConsoleTab("input")}
              style={{
                padding: "5px 12px",
                borderRadius: 7,
                border: activeConsoleTab === "input" ? "1px solid var(--border)" : "1px solid transparent",
                background: activeConsoleTab === "input" ? "var(--surface)" : "transparent",
                color: activeConsoleTab === "input" ? "var(--text)" : "var(--text3)",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Custom input (stdin)
            </button>

            {executionMeta && statusLabel && (
              <span
                className="tabular-nums"
                style={{
                  marginLeft: 8,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: statusColor,
                }}
              >
                {statusLabel} · {executionMeta.timeMs}ms
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={runCode}
              disabled={isExecuting}
              className="btn-press"
              title="Run code (Ctrl+Enter)"
              style={{
                height: 36,
                padding: "0 14px",
                borderRadius: 8,
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text)",
                fontSize: 13.5,
                fontWeight: 600,
                cursor: isExecuting ? "not-allowed" : "pointer",
                opacity: isExecuting ? 0.65 : 1,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Play size={14} aria-hidden="true" />
              <span>{isExecuting ? "Running..." : "Run"}</span>
            </button>

            <button
              type="button"
              onClick={() => onSubmitSolution(code, language)}
              disabled={isExecuting}
              className="btn-press"
              style={{
                height: 36,
                padding: "0 16px",
                borderRadius: 8,
                border: "1px solid var(--border-dark)",
                background: "var(--forge)",
                color: "var(--forge-contrast)",
                fontSize: 13.5,
                fontWeight: 600,
                cursor: isExecuting ? "not-allowed" : "pointer",
                opacity: isExecuting ? 0.65 : 1,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Send size={13} aria-hidden="true" />
              <span>Submit &amp; Verify</span>
            </button>
          </div>
        </div>

        {/* Console Body */}
        <div style={{ flex: 1, overflow: "auto", padding: "12px 16px" }}>
          {activeConsoleTab === "output" ? (
            <pre
              style={{
                margin: 0,
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 13,
                lineHeight: 1.6,
                color:
                  executionMeta?.status === "COMPILATION_ERROR" ||
                  executionMeta?.status === "RUNTIME_ERROR" ||
                  executionMeta?.status === "ERROR"
                    ? "var(--red)"
                    : "var(--text)",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {output || "Press Run (Ctrl+Enter) to execute your code against custom stdin."}
            </pre>
          ) : (
            <textarea
              aria-label="Standard input (stdin)"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Enter custom stdin passed to your program..."
              style={{
                width: "100%",
                height: "100%",
                border: "1px solid var(--border)",
                borderRadius: 8,
                padding: "8px 10px",
                background: "var(--surface)",
                color: "var(--text)",
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 13.5,
                resize: "none",
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
