// path: packages\core\src\intelligence\queries\fileQueries.ts

import type { GraphNode } from "../../graph/index.js";
import type { RepositoryGraph, RepositoryEntity } from "../../graph/index.js";
import { DependencyQueries } from "./dependencyQueries.js";
import type { EntityQueries } from "./entityQueries.js";
import type { EntryPointQueries } from "./entryPointQueries.js";

export class FileQueries {

    constructor(
        private readonly graph: RepositoryGraph,
        private readonly dependencies: DependencyQueries,
        private readonly entities: EntityQueries,
        private readonly entryPoints: EntryPointQueries,

    ) { }

    findByPath(
        path: string,
    ): GraphNode | undefined {

        return this.graph.getNode(path);

    }

    findImportedEntities(
        path: string,
    ): readonly RepositoryEntity[] {

        return this.dependencies
            .findFileDependencies(path)
            .flatMap(
                node =>
                    this.entities.findByFile(
                        node.document.file.path,
                    ),
            );

    }

    getAll(): readonly GraphNode[] {

        return this.graph.getNodes();

    }

    getRootFiles(): readonly GraphNode[] {

        return this.getAll().filter(
            file =>
                this.dependencies
                    .findFileDependents(
                        file.document.file.path,
                    ).length === 0,
        );

    }

    getLeafFiles(): readonly GraphNode[] {

        return this.getAll().filter(
            file =>
                this.dependencies
                    .findFileDependencies(
                        file.document.file.path,
                    ).length === 0,
        );

    }

    isUnused(path: string): boolean {
        const file = this.graph.getNode(path);

        if (!file) {
            return false;
        }

        if (this.entryPoints.has(file.document.file.relativePath)) {
            return false;
        }

        return this.dependencies
            .findFileDependents(path)
            .length === 0;
    }

    findUnused(): readonly GraphNode[] {

        return this.getAll().filter(
            file =>
                this.isUnused(
                    file.document.file.path,
                ),
        );

    }
}