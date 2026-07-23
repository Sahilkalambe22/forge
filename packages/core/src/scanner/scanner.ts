// path: packages/core/src/scanner/scanner.ts

import { findRepositoryRoot } from "./repositoryRoot.js";
import { scanPackageJson } from "./packageScanner.js";
import { scanDependencies } from "./dependencyScanner.js";
import { writeProjectFile } from "./projectWriter.js";

import {
  info,
  success,
} from "../shared/logger.js";

import { buildIndex } from "../indexer/indexer.js";

export async function scanRepository() {
  info("📁 Scanning repository...");

  const root = await findRepositoryRoot();
  success("Repository root found");

  const repository = await scanPackageJson(root);
  success("package.json loaded");

  const frameworks = scanDependencies({
    dependencies: repository.dependencies,
    devDependencies: repository.devDependencies,
    engines: {
      node: repository.nodeVersion,
    },
  });

  success("Dependencies detected");

  const index = await buildIndex(repository.root);
  success(`Collected ${index.sourceFiles.length} files`);

  await writeProjectFile(repository, frameworks);
  success(".ai/project.json written");

  info("");
  success("Repository indexed successfully.");

  return {
    repository,
    frameworks,
    index,
  };
}