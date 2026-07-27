// path: packages/core/src/graph/relationships/builder.ts

import { RepositoryGraph } from "../graph.js";
import { buildImportRelationships } from "./imports.js";
import { buildComponentRelationships } from "./components.js";

export function buildRelationships(
  graph: RepositoryGraph,
): void {
  buildImportRelationships(graph);
  buildComponentRelationships(graph);
}