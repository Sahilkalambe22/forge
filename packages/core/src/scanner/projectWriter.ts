import path from "node:path";

import { ensureDirectory } from "../shared/fileSystem.js";
import type {
  RepositoryInfo,
  DetectedDependencies,
} from "../shared/types.js";

import { writeFile } from "node:fs/promises";

export async function writeProjectFile(
  repository: RepositoryInfo,
  frameworks: DetectedDependencies
): Promise<void> {
  const aiDirectory = path.join(repository.root, ".ai");

  await ensureDirectory(aiDirectory);

  const projectFile = path.join(aiDirectory, "project.json");

  const project = {
    name: "forge",
    root: repository.root,

    packageManager: repository.packageManager,

    nodeVersion: repository.nodeVersion,

    frameworks,

    scannedAt: new Date().toISOString(),
  };

  await writeFile(
    projectFile,
    JSON.stringify(project, null, 2),
    "utf-8"
  );
}