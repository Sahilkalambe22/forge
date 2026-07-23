// path: packages/core/src/indexer/fileCollector.ts

import { readdir, stat } from "node:fs/promises";
import path from "node:path";

import { shouldIgnore } from "./ignore.js";
import type { SourceFile } from "../shared/index.js";
import { normalizePath } from "../shared/index.js";

export async function collectFiles(root: string): Promise<SourceFile[]> {
  const files: SourceFile[] = [];

  async function walk(directory: string): Promise<void> {
    const entries = await readdir(directory, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      const fullPath = normalizePath(
        path.join(directory, entry.name),
        );

      if (shouldIgnore(fullPath)) {
        continue;
      }

      if (entry.isDirectory()) {
        await walk(fullPath);
        continue;
      }

      const file = await stat(fullPath);

    files.push({
    path: fullPath,
    extension: path.extname(fullPath),
    relativePath: normalizePath(
        path.relative(root, fullPath),
    ),
    size: file.size,
    });
    }
  }

  await walk(root);

  return files;
}