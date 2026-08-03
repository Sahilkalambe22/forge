// path: packages\core\src\graph\relationships\builders\relationshipBuilder.ts

import type { RepositoryGraph } from "../../graph.js";
import type { Resolver } from "../../../resolver/index.js";

export interface RelationshipBuilder {

    /**
     * Builds semantic relationships and adds them
     * to the repository graph.
     */
    build(
        graph: RepositoryGraph,
        resolver: Resolver,
    ): void;

}