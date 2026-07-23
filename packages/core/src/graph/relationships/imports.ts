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
      console.log("\n----------------");
console.log("Importer :", node.document.file.path);
console.log("Import   :", imported.source);
console.log("Resolved :", targetPath);

      const importedNode =
        graph.findNodeByBasePath(targetPath);

        console.log(
  "Lookup   :",
  importedNode?.document.file.path ?? "NOT FOUND",
);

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