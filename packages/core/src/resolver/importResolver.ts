// path: packages\core\src\resolver\importResolver.ts

import type {
    GraphNode,
    RepositoryGraph,
} from "../graph/index.js";

import type {
    ResolvedImport,
} from "./types.js";

import {
    isRelativeImport,
    resolveImportPath,
} from "./pathResolver.js";

export function resolveImports(
    graph: RepositoryGraph,
    node: GraphNode,
): ResolvedImport[] {

    const imports: ResolvedImport[] = [];

    for (const imported of node.document.imports) {

        if (!isRelativeImport(imported.source)) {
            continue;
        }

        const resolvedBasePath =
            resolveImportPath(
                node.document.file.path,
                imported.source,
            );

        const target =
            graph.findNodeByBasePath(
                resolvedBasePath,
            );

        imports.push({
            source: imported.source,
            target: target ?? null,
        });

    }

    return imports;
}