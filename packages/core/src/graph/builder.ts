// path: packages/core/src/graph/builder.ts

import { RepositoryGraph } from "./graph.js";
import { buildEntities } from "./entities/entityBuilder.js";
import { buildRelationships } from "./relationships/index.js";


import type { ParsedDocument } from "../parser/types.js";
import { buildSymbols } from "../symbols/index.js";

export function buildRepositoryGraph(
    documents: ParsedDocument[],
): RepositoryGraph {

    const graph = new RepositoryGraph();

    // PASS 1
    for (const document of documents) {

        const entities =
            buildEntities(document);

        graph.addNode({

            document,
            symbols: buildSymbols(document),
            entities,
        });
    }

    // PASS 2
    buildRelationships(graph);

    return graph;
}