// path: packages\core\src\intelligence\queries\fileQueries.ts

import type { GraphNode } from "../../graph/index.js";
import type { RepositoryGraph } from "../../graph/index.js";

export class FileQueries {

    constructor(
        private readonly graph: RepositoryGraph,
    ) {}

    findByPath(
        path: string,
    ): GraphNode | undefined {

        return this.graph.getNode(path);

    }

    getAll(): readonly GraphNode[] {

        return this.graph.getNodes();

    }

    getRootFiles(): readonly GraphNode[] {

        return this.getAll().filter(
            file =>
                this.getDependents(
                    file.document.file.path,
                ).length === 0,
        );

    }

    getLeafFiles(): readonly GraphNode[] {

        return this.getAll().filter(
            file =>
                this.getDependencies(
                    file.document.file.path,
                ).length === 0,
        );

    }

    private getDependencies(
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

    private getDependents(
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