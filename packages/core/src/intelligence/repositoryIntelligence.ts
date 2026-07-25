// path: packages\core\src\intelligence\repositoryIntelligence.ts

import { RepositoryGraph } from "../graph/graph.js";
import type {
    GraphNode,
    RepositoryEntity,
} from "../graph/types.js";

/**
 * High-level repository query API.
 *
 * Higher-level packages should depend on this class
 * instead of accessing RepositoryGraph directly.
 */
export class RepositoryIntelligence {
    constructor(
        private readonly graph: RepositoryGraph,
    ) {}

    findNode(
        path: string,
    ): GraphNode | undefined {
        return this.graph.getNode(path);
    }

    findEntityById(
        id: string,
    ): RepositoryEntity | undefined {
        return this.graph.findEntityById(id);
    }

    findEntitiesByName(
        name: string,
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByName(name);
    }

    findEntitiesByType(
        type: RepositoryEntity["type"],
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByType(type);
    }
}