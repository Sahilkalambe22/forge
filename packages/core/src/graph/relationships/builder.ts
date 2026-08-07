// path: packages/core/src/graph/relationships/builder.ts

import { RepositoryGraph } from "../graph.js";

import { Resolver } from "../../resolver/index.js";

import { buildImportRelationships } from "./imports.js";
import { buildComponentRelationships } from "./components.js";

import type { RelationshipBuilder } from "./builders/index.js";

export function buildRelationships(
    graph: RepositoryGraph,
    builders: readonly RelationshipBuilder[],
): void {

    //
    // File relationships.
    //

    buildImportRelationships(graph);

    //
    // Legacy entity relationships.
    //

    buildComponentRelationships(graph);

    //
    // Semantic relationships.
    //

    const resolver =
        new Resolver(graph);

    for (const builder of builders) {
        builder.build(
            graph,
            resolver,
        );
    }

}