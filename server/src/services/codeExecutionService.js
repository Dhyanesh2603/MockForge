import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

// Detect available compilers/interpreters
const findExecutable = async (name) => {
  try {
    return await new Promise((resolve) => {
      const isWin = process.platform === "win32";
      const cmd = isWin ? "where.exe" : "which";
      const p = spawn(cmd, [name], { shell: true });
      let out = "";
      p.stdout.on("data", (d) => (out += d));
      p.on("close", (code) => {
        if (code === 0 && out.trim()) {
          resolve(out.trim().split(/\r?\n/)[0]);
        } else {
          resolve(null);
        }
      });
      p.on("error", () => resolve(null));
    });
  } catch {
    return null;
  }
};

const LLVM_BIN_DIR = path.join(
  os.homedir(),
  "AppData",
  "Local",
  "Microsoft",
  "WinGet",
  "Packages",
  "MartinStorsjo.LLVM-MinGW.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe",
  "llvm-mingw-20261020-ucrt-x86_64",
  "bin"
);

if (!process.env.PATH.includes(LLVM_BIN_DIR)) {
  process.env.PATH = `${LLVM_BIN_DIR};${process.env.PATH}`;
}
const KNOWN_CLANG_EXE = path.join(LLVM_BIN_DIR, "clang++.exe");

const findCppCompiler = async () => {
  try {
    await fs.access(KNOWN_CLANG_EXE);
    return KNOWN_CLANG_EXE;
  } catch {}

  const onPath = (await findExecutable("clang++")) || (await findExecutable("g++")) || (await findExecutable("gcc"));
  if (onPath) return onPath;

  const candidateDirs = [
    "C:\\Program Files\\LLVM-MinGW\\bin",
    "C:\\Program Files (x86)\\LLVM-MinGW\\bin",
    "C:\\msys64\\ucrt64\\bin",
    "C:\\msys64\\mingw64\\bin",
    "C:\\w64devkit\\bin",
    path.join(os.homedir(), "AppData", "Local", "Microsoft", "WinGet", "Packages"),
  ];

  for (const dir of candidateDirs) {
    try {
      const files = await fs.readdir(dir, { recursive: true });
      for (const file of files) {
        if (typeof file === "string" && (file.endsWith("g++.exe") || file.endsWith("clang++.exe"))) {
          const full = path.join(dir, file);
          return full;
        }
      }
    } catch {
      // continue
    }
  }

  return null;
};

/**
 * Execute child process safely with stdin, timeout, and buffer limits
 */
const runProcess = ({ command, args, cwd, stdin = "", timeoutMs = 6000, maxBuffer = 1024 * 1024 * 2 }) => {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdout = "";
    let stderr = "";
    let killedByTimeout = false;

    const child = spawn(command, args, {
      cwd,
      shell: false,
      stdio: ["pipe", "pipe", "pipe"],
    });

    const timer = setTimeout(() => {
      killedByTimeout = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    if (stdin) {
      child.stdin.write(stdin);
    }
    child.stdin.end();

    child.stdout.on("data", (data) => {
      if (stdout.length < maxBuffer) {
        stdout += data.toString();
      }
    });

    child.stderr.on("data", (data) => {
      if (stderr.length < maxBuffer) {
        stderr += data.toString();
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        success: false,
        stdout,
        stderr: err.message,
        exitCode: 1,
        executionTimeMs: Date.now() - startTime,
        status: "PROCESS_ERROR",
      });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      const executionTimeMs = Date.now() - startTime;

      if (killedByTimeout) {
        resolve({
          success: false,
          stdout,
          stderr: `Time Limit Exceeded (${(timeoutMs / 1000).toFixed(1)}s limit reached)`,
          exitCode: 124,
          executionTimeMs,
          status: "TIME_LIMIT_EXCEEDED",
        });
      } else {
        resolve({
          success: code === 0,
          stdout,
          stderr,
          exitCode: code ?? 0,
          executionTimeMs,
          status: code === 0 ? "SUCCESS" : "RUNTIME_ERROR",
        });
      }
    });
  });
};

/**
 * Main Code Execution Router
 */
export const executeCode = async ({ language = "javascript", code = "", stdin = "", timeoutMs = 6000 }) => {
  const normLang = (language || "javascript").toLowerCase().trim();
  const runId = `forge_run_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const tempDir = path.join(os.tmpdir(), runId);

  await fs.mkdir(tempDir, { recursive: true });

  try {
    // ── 1. PYTHON 3 ──────────────────────────────────────────────────────────
    if (normLang.includes("python") || normLang === "py") {
      const scriptPath = path.join(tempDir, "solution.py");
      await fs.writeFile(scriptPath, code, "utf8");

      const pyExe = (await findExecutable("python")) || (await findExecutable("py")) || "python";
      const result = await runProcess({
        command: pyExe,
        args: ["-u", "solution.py"],
        cwd: tempDir,
        stdin,
        timeoutMs,
      });

      return result;
    }

    // ── 2. JAVASCRIPT (Node.js) ──────────────────────────────────────────────
    if (normLang.includes("javascript") || normLang === "js" || normLang.includes("node")) {
      const scriptPath = path.join(tempDir, "solution.js");
      await fs.writeFile(scriptPath, code, "utf8");

      const nodeExe = (await findExecutable("node")) || "node";
      const result = await runProcess({
        command: nodeExe,
        args: ["solution.js"],
        cwd: tempDir,
        stdin,
        timeoutMs,
      });

      return result;
    }

    // ── 3. JAVA (OpenJDK / Oracle JDK) ──────────────────────────────────────
    if (normLang.includes("java")) {
      // Discover or assign class name
      const classMatch = code.match(/public\s+class\s+([A-Za-z0-9_$]+)/);
      const className = classMatch ? classMatch[1] : "Solution";
      const javaFileName = `${className}.java`;
      const javaFilePath = path.join(tempDir, javaFileName);

      // If no public class is specified, ensure it has a class wrapper if bare code
      let finalCode = code;
      if (!code.includes("class ")) {
        finalCode = `
import java.util.*;
import java.io.*;

public class Solution {
    public static void main(String[] args) {
        ${code}
    }
}`;
      }

      await fs.writeFile(javaFilePath, finalCode, "utf8");

      const javacExe = (await findExecutable("javac")) || "javac";
      const javaExe = (await findExecutable("java")) || "java";

      // Compile stage
      const compileRes = await runProcess({
        command: javacExe,
        args: [javaFileName],
        cwd: tempDir,
        timeoutMs: 8000,
      });

      if (!compileRes.success) {
        return {
          success: false,
          stdout: "",
          stderr: compileRes.stderr || compileRes.stdout,
          exitCode: compileRes.exitCode,
          executionTimeMs: compileRes.executionTimeMs,
          status: "COMPILATION_ERROR",
        };
      }

      // Execute stage
      const runRes = await runProcess({
        command: javaExe,
        args: [className],
        cwd: tempDir,
        stdin,
        timeoutMs,
      });

      return runRes;
    }

    // ── 4. C++ (GCC / Clang) ─────────────────────────────────────────────────
    if (normLang.includes("cpp") || normLang.includes("c++")) {
      const cppCompiler = await findCppCompiler();
      if (!cppCompiler) {
        return {
          success: false,
          stdout: "",
          stderr: "C++ compiler (g++ / clang++) is not currently detected on the execution host.\nPlease use Python, Java, or JavaScript for live execution.",
          exitCode: 1,
          executionTimeMs: 0,
          status: "COMPILER_UNAVAILABLE",
        };
      }

      const cppFilePath = path.join(tempDir, "solution.cpp");
      const exeName = process.platform === "win32" ? "solution.exe" : "solution.out";
      await fs.writeFile(cppFilePath, code, "utf8");

      // Compile stage: g++ -O2 -std=c++20 solution.cpp -o solution.exe
      const compileRes = await runProcess({
        command: cppCompiler,
        args: ["-static", "-O2", "-std=c++20", "solution.cpp", "-o", exeName],
        cwd: tempDir,
        timeoutMs: 10000,
      });

      if (!compileRes.success) {
        return {
          success: false,
          stdout: "",
          stderr: compileRes.stderr || compileRes.stdout,
          exitCode: compileRes.exitCode,
          executionTimeMs: compileRes.executionTimeMs,
          status: "COMPILATION_ERROR",
        };
      }

      // Execute stage: ./solution.exe
      const runRes = await runProcess({
        command: path.join(tempDir, exeName),
        args: [],
        cwd: tempDir,
        stdin,
        timeoutMs,
      });

      return runRes;
    }

    return {
      success: false,
      stdout: "",
      stderr: `Unsupported execution language: "${language}". Supported: python, javascript, java, cpp.`,
      exitCode: 1,
      executionTimeMs: 0,
      status: "UNSUPPORTED_LANGUAGE",
    };
  } finally {
    // Clean up temporary workspace directory
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup error
    }
  }
};
