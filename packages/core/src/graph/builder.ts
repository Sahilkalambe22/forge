// packages/core/src/graph/builder.ts

import { RepositoryGraph } from "./graph.js";
import { buildEntities } from "./entities/entityBuilder.js";
import { buildRelationships } from "./relationships/index.js";

import type { ParsedDocument } from "../parser/types.js";
import { buildReferences } from "../references/builder.js";
import { buildSymbols } from "../symbols/index.js";

export function buildRepositoryGraph(
    documents: ParsedDocument[],
): RepositoryGraph {
    const graph = new RepositoryGraph();

    // PASS 1
    for (const document of documents) {
        const symbols = buildSymbols(document);
        const references = buildReferences(document);
        const entities = buildEntities(document);

        graph.addNode({
            document,
            symbols,
            references,
            entities,
        });
    }

    // PASS 2
    buildRelationships(graph);

    return graph;
}