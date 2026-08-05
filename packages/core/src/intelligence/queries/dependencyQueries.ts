// path: packages\core\src\intelligence\queries\dependencyQueries.ts

import type {
    GraphNode,
    RepositoryEntity,
} from "../../graph/index.js";

import type { RepositoryGraph } from "../../graph/index.js";

export class DependencyQueries {

    constructor(
        private readonly graph: RepositoryGraph,
    ) {}

    findDependencies(
        entityId: string,
    ): readonly RepositoryEntity[] {

        return this.graph
            .findRelationshipsFrom(entityId)
            .map(
                relationship =>
                    this.graph.findEntityById(
                        relationship.to,
                    ),
            )
            .filter(
                (
                    entity,
                ): entity is RepositoryEntity =>
                    entity !== undefined,
            );

    }

    findDependents(
        entityId: string,
    ): readonly RepositoryEntity[] {

        return this.graph
            .findRelationshipsTo(entityId)
            .map(
                relationship =>
                    this.graph.findEntityById(
                        relationship.from,
                    ),
            )
            .filter(
                (
                    entity,
                ): entity is RepositoryEntity =>
                    entity !== undefined,
            );

    }

    findFileDependencies(
        path: string,
    ): readonly GraphNode[] {

        return this.graph
            .getOutgoingFileRelationships(path)
            .map(
                relationship =>
                    this.graph.getNode(
                        relationship.target,
                    ),
            )
            .filter(
                (
                    node,
                ): node is GraphNode =>
                    node !== undefined,
            );

    }

    findFileDependents(
        path: string,
    ): readonly GraphNode[] {

        return this.graph
            .getIncomingFileRelationships(path)
            .map(
                relationship =>
                    this.graph.getNode(
                        relationship.source,
                    ),
            )
            .filter(
                (
                    node,
                ): node is GraphNode =>
                    node !== undefined,
            );

    }

}