// path: packages/core/src/graph/relationships/imports.ts

// path: packages/core/src/graph/relationships/imports.ts

import path from "node:path";

import type { RepositoryGraph } from "../graph.js";

import {
    isRelativeImport,
    resolveImportPath,
} from "../../resolver/pathResolver.js";

import { fileRelationshipId } from "../utils.js";

const SOURCE_EXTENSIONS = new Set([
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
]);

export function buildImportRelationships(
    graph: RepositoryGraph,
): void {
    for (const node of graph.getNodes()) {
        for (const imported of node.document.imports) {
            if (!isRelativeImport(imported.source)) {
                continue;
            }

            const targetPath = resolveImportPath(
                node.document.file.path,
                imported.source,
            );

            const extension = path.extname(imported.source).toLowerCase();

            const canResolveByBasePath =
                !extension || SOURCE_EXTENSIONS.has(extension);

            const importedNode = canResolveByBasePath
                ? graph.findNodeByBasePath(targetPath)
                : graph.getNode(targetPath);

            if (!importedNode) {
                continue;
            }

            graph.addFileRelationship({
                id: fileRelationshipId(
                    node.document.file.path,
                    importedNode.document.file.path,
                ),
                type: "imports",
                source: node.document.file.path,
                target: importedNode.document.file.path,
            });
        }
    }
}