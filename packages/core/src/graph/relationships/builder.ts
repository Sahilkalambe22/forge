// path: packages/core/src/graph/relationships/builder.ts

import { RepositoryGraph } from "../graph.js";

import { Resolver } from "../../resolver/index.js";

import { buildImportRelationships } from "./imports.js";
import { buildComponentRelationships } from "./components.js";

import type {
    RelationshipBuilder,
} from "./builders/index.js";

import {
    CallRelationshipBuilder,
} from "./builders/index.js";

export function buildRelationships(
    graph: RepositoryGraph,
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

    const builders: RelationshipBuilder[] = [
        new CallRelationshipBuilder(),
    ];

    for (const builder of builders) {
        builder.build(
            graph,
            resolver,
        );
    }

}