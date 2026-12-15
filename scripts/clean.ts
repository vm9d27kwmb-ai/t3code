#!/usr/bin/env node

// Cross-platform replacement for the root `clean` script, which used `rm -rf`.
import { existsSync, readdirSync, rmSync, statSync } from "node:fs";
import * as path from "node:path";

function removePath(target: string): void {
  if (existsSync(target)) {
    rmSync(target, { recursive: true, force: true });
  }
}

function isDirectory(target: string): boolean {
  try {
    return statSync(target).isDirectory();
  } catch {
    return false;
  }
}

function removeWorkspaceArtifacts(workspace: string, entry: string, isApp: boolean): void {
  const base = path.join(workspace, entry);
  removePath(path.join(base, "node_modules"));
  if (isApp) {
    removePath(path.join(base, "dist"));
    removePath(path.join(base, "dist-electron"));
  } else {
    removePath(path.join(base, "dist"));
  }
  removePath(path.join(base, ".vite-plus"));
}

removePath("node_modules");
removePath(".vite-plus");

for (const workspace of ["apps", "packages"]) {
  if (!existsSync(workspace)) continue;
  for (const entry of readdirSync(workspace)) {
    const base = path.join(workspace, entry);
    if (!isDirectory(base)) continue;
    removeWorkspaceArtifacts(workspace, entry, workspace === "apps");
  }
}
