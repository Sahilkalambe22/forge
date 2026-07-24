// path: packages/core/src/graph/relationships/imports.ts

import type { RepositoryGraph } from "../graph.js";

import {
  isRelativeImport,
  resolveImportPath,
} from "../../resolver/pathResolver.js";

import { fileRelationshipId } from "../utils.js";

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
      const importedNode =
        graph.findNodeByBasePath(targetPath);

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