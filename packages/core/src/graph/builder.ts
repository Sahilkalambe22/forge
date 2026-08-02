// packages/core/src/graph/builder.ts

import { RepositoryGraph } from "./graph.js";

import {
    buildEntities,
    type EntityBuilder,
} from "./entities/entityBuilder.js";

import { buildRelationships } from "./relationships/index.js";

import type { ParsedDocument } from "../parser/types.js";

import { buildReferences } from "../references/builder.js";
import { buildSymbols } from "../symbols/index.js";

export function buildRepositoryGraph(
    root: string,
    documents: ParsedDocument[],
    entityBuilders: readonly EntityBuilder[],
): RepositoryGraph {

    const graph = new RepositoryGraph(root);

    for (const document of documents) {

        const symbols = buildSymbols(document);
        const references = buildReferences(document);
        const entities = buildEntities(
            document,
            entityBuilders,
        );

        graph.addNode({
            document,
            symbols,
            references,
            entities,
        });
    }

    buildRelationships(graph);

    return graph;
}