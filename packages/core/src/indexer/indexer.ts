// path: packages/core/src/indexer/indexer.ts

import { collectFiles } from "./fileCollector.js";
import type { RepositoryIndex } from "../shared/types.js";

export async function buildIndex(
  root: string
): Promise<RepositoryIndex> {
  const files = await collectFiles(root);

  return {
    sourceFiles: files,
  };
}