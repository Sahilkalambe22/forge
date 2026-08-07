// packages/core/src/graph/builder.ts

import { RepositoryGraph } from "./graph.js";

import {
    buildEntities,
    type EntityBuilder,
} from "./entities/entityBuilder.js";

import { buildRelationships } from "./relationships/index.js";

import type { ParsedDocument } from "../parser/index.js";

import { buildReferences } from "../references/index.js";
import { buildSymbols } from "../symbols/index.js";
import type {RelationshipBuilder,} from "./relationships/builders/index.js";

export function buildRepositoryGraph(
    root: string,
    documents: ParsedDocument[],
    entityBuilders: readonly EntityBuilder[],
    relationshipBuilders: readonly RelationshipBuilder[],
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

    buildRelationships(graph, relationshipBuilders);

    return graph;
}