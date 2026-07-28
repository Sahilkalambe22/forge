// packages/core/src/engine/builder.ts

import { RepositoryGraph } from "../graph/index.js";

import { createEngine } from "./factory.js";

export function createForgeEngine(
    graph: RepositoryGraph,
) {
    return createEngine(graph);
}