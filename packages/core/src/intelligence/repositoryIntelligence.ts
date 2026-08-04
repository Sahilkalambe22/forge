// packages/core/src/intelligence/repositoryIntelligence.ts

import path from "node:path";

import { RepositoryGraph } from "../graph/graph.js";

import type {
    GraphNode,
    RepositoryEntity,
} from "../graph/types.js";

import {
    Resolver,
    ResolvedEntity,
    ResolvedReference,
} from "../resolver/index.js";

import type { ComponentInfo } from "./types.js";

import {
    EntityQueries,
    DependencyQueries,
    ReferenceQueries,
    FileQueries,
    DocumentQueries,
    SymbolQueries,
} from "./queries/index.js";

export class RepositoryIntelligence {

    readonly entities: EntityQueries;

    readonly dependencies: DependencyQueries;

    readonly references: ReferenceQueries;

    readonly files: FileQueries;

    readonly documents: DocumentQueries;

    readonly symbols: SymbolQueries;

    constructor(
        private readonly graph: RepositoryGraph,
        private readonly resolver: Resolver,
    ) {

        const references =
            new ReferenceQueries(
                graph,
                resolver,
            );

        const dependencies =
            new DependencyQueries(graph);

        this.references = references;
        this.dependencies = dependencies;

        this.entities =
            new EntityQueries(
                graph,
                references,
            );

        this.files =
            new FileQueries(
                graph,
                dependencies,
            );

        this.documents =
            new DocumentQueries(graph);

        this.symbols =
            new SymbolQueries(graph);

    }

    findFile(
        path: string,
    ): GraphNode | undefined {

        return this.files.findByPath(path);

    }

    toRepositoryPath(
        absolutePath: string,
    ): string {

        return path
            .relative(this.graph.root, absolutePath)
            .replaceAll("\\", "/");

    }

    //
    // Entity Queries
    //

    findEntityById(
        id: string,
    ): RepositoryEntity | undefined {

        return this.entities.findById(id);

    }

    findEntitiesByName(
        name: string,
    ): readonly RepositoryEntity[] {

        return this.entities.findByName(name);

    }

    findEntitiesByType(
        type: RepositoryEntity["type"],
    ): readonly RepositoryEntity[] {

        return this.entities.findByType(type);

    }

    findEntitiesByFile(
        file: string,
    ): readonly RepositoryEntity[] {

        return this.entities.findByFile(file);

    }

    findUnusedEntities(): readonly RepositoryEntity[] {

        return this.entities.findUnused();

    }

    findEntityByName(
        type: RepositoryEntity["type"],
        name: string,
    ): RepositoryEntity | undefined {

        return this
            .findEntitiesByName(name)
            .find(
                entity => entity.type === type,
            );

    }

    //
    // Dependency Queries
    //

    getDependencies(
        entityId: string,
    ): readonly RepositoryEntity[] {

        return this.dependencies
            .getDependencies(entityId);

    }

    getDependents(
        entityId: string,
    ): readonly RepositoryEntity[] {

        return this.dependencies
            .getDependents(entityId);

    }

    getFileDependencies(
        path: string,
    ): readonly GraphNode[] {

        return this.dependencies
            .getFileDependencies(path);

    }

    getFileDependents(
        path: string,
    ): readonly GraphNode[] {

        return this.dependencies
            .getFileDependents(path);

    }

    //
    // Reference Queries
    //

    findReferences(
        entityId: string,
    ): readonly ResolvedReference[] {

        return this.references.findReferences(
            entityId,
        );

    }

    //
    // Remaining API
    //

    getFiles(): readonly GraphNode[] {

        return this.files.getAll();

    }

    getEntities(): readonly RepositoryEntity[] {

        return this.entities.getAll();

    }

    findRootFiles(): readonly GraphNode[] {

        return this.files.getRootFiles();

    }

    findLeafFiles(): readonly GraphNode[] {

        return this.files.getLeafFiles();

    }

    getComponents(): ComponentInfo[] {

        return this.entities
            .findByType("component")
            .map(
                component => ({
                    name: component.name,
                    path: component.file,
                }),
            );

    }

    resolveEntity(
        entityId: string,
    ): ResolvedEntity | null {

        return this.resolver.resolveEntity(
            entityId,
        );

    }

}