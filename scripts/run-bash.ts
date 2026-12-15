#!/usr/bin/env node

// Runs a bash script, resolving bash.exe from Git for Windows on Windows.
import { spawn } from "node:child_process";
import { accessSync } from "node:fs";
import * as path from "node:path";

function isExecutable(filePath: string): boolean {
  try {
    accessSync(filePath);
    return true;
  } catch {
    return false;
  }
}

function bashCandidatesFromPath(): string[] {
  const pathEnv = process.env.PATH ?? "";
  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  const names = process.platform === "win32" ? ["bash.exe", "bash"] : ["bash"];
  const out: string[] = [];
  for (const dir of dirs) {
    for (const name of names) {
      const candidate = path.join(dir, name);
      if (isExecutable(candidate)) out.push(candidate);
    }
  }
  return out;
}

function findBashBesideGit(gitPath: string): string | undefined {
  // git.exe usually lives in <root>\cmd or <root>\bin; bash.exe in <root>\bin.
  const dir = path.dirname(gitPath);
  const candidates = [path.join(path.dirname(dir), "bin", "bash.exe"), path.join(dir, "bin", "bash.exe")];
  for (const candidate of candidates) {
    if (isExecutable(candidate)) return candidate;
  }
  return undefined;
}

function resolveBash(): string | undefined {
  if (process.platform !== "win32") return "bash";
  const fromPath = bashCandidatesFromPath();
  if (fromPath.length > 0) return fromPath[0];
  const pathEnv = process.env.PATH ?? "";
  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    const gitPath = path.join(dir, "git.exe");
    if (isExecutable(gitPath)) return findBashBesideGit(gitPath);
  }
  return undefined;
}

const bash = resolveBash();
if (!bash) {
  console.error("run-bash: bash not found (install Git for Windows or add bash to PATH)");
  process.exit(1);
}

const script = process.argv[2];
if (!script) {
  console.error("usage: node run-bash.ts <script> [args...]");
  process.exit(1);
}
const child = spawn(bash, [script, ...process.argv.slice(3)], { stdio: "inherit" });
child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
