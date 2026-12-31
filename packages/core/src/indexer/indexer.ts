// path: packages/core/src/indexer/indexer.ts

import { collectFiles } from "./fileCollector.js";
import type { RepositoryIndex } from "../shared/types.js";
import type { RepositoryFileOverlay } from "../shared/types.js";

export async function buildIndex(
    root: string,
    overlay?: RepositoryFileOverlay,
): Promise<RepositoryIndex> {
    const files = await collectFiles(root, overlay);

    return {
        sourceFiles: files,
    };
}