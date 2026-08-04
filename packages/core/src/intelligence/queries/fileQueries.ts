// path: packages\core\src\intelligence\queries\fileQueries.ts

import type { GraphNode } from "../../graph/index.js";
import type { RepositoryGraph } from "../../graph/index.js";
import { DependencyQueries } from "./dependencyQueries.js";

export class FileQueries {

    constructor(
        private readonly graph: RepositoryGraph,
        private readonly dependencies: DependencyQueries,
    ) { }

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
                this.dependencies
                    .getFileDependents(
                        file.document.file.path,
                    ).length === 0,
        );

    }

    getLeafFiles(): readonly GraphNode[] {

        return this.getAll().filter(
            file =>
                this.dependencies
                    .getFileDependencies(
                        file.document.file.path,
                    ).length === 0,
        );

    }
}