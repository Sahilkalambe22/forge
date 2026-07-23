// path: packages/core/src/indexer/ignore.ts

import path from "node:path";

const IGNORED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  ".ai",
  "dist",
  "build",
  "coverage",
  ".next",
  ".idea",
  ".vscode",
]);

export function shouldIgnore(
  filePath: string,
): boolean {
  const parts = filePath.split("/");

  return parts.some(part =>
    IGNORED_DIRECTORIES.has(part),
  );
}