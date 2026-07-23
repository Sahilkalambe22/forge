// path: packages/core/src/scanner/packageScanner.ts

import { readFile } from "node:fs/promises";
import path from "node:path";

import type { RepositoryInfo } from "../shared/types.js";

export async function scanPackageJson(
  root: string
): Promise<RepositoryInfo> {
  const packageJsonPath = path.join(root, "package.json");

  const content = await readFile(packageJsonPath, "utf-8");
  const pkg = JSON.parse(content);

  return {
    name: pkg.name ?? "unknown",
    root,
    packageManager: "npm",
    nodeVersion: process.version,
    dependencies: pkg.dependencies ?? {},
    devDependencies: pkg.devDependencies ?? {},
  };
}