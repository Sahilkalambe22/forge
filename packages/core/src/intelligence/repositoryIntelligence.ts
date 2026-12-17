// path: packages\core\src\intelligence\repositoryIntelligence.ts

import path from "node:path";

import { RepositoryGraph } from "../graph/index.js";
import type { GraphNode } from "../graph/index.js";
import type { Project } from "../project/index.js";

import {
    Resolver,
    ResolvedEntity,
} from "../resolver/index.js";

import type { ComponentInfo } from "./types.js";

import {
    EntityQueries,
    DependencyQueries,
    ReferenceQueries,
    FileQueries,
    DocumentQueries,
    SymbolQueries,
    EntryPointQueries,
} from "./queries/index.js";

export class RepositoryIntelligence {

    readonly entities: EntityQueries;

    readonly dependencies: DependencyQueries;

    readonly references: ReferenceQueries;

    readonly files: FileQueries;

    readonly documents: DocumentQueries;

    readonly symbols: SymbolQueries;

    readonly entryPoints: EntryPointQueries;

    constructor(
        private readonly graph: RepositoryGraph,
        private readonly resolver: Resolver,
        private readonly project: Project,
    ) {

        const references =
            new ReferenceQueries(resolver);

        const dependencies =
            new DependencyQueries(graph);

        this.references = references;

        this.dependencies = dependencies;
        this.entryPoints =
            new EntryPointQueries(
                project,
            );

        this.entities =
            new EntityQueries(
                graph,
                references,
                dependencies,
            );

        this.files =
            new FileQueries(
                graph,
                dependencies,
                this.entities,
                this.entryPoints,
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
            .relative(
                this.graph.root,
                absolutePath,
            )
            .replaceAll("\\", "/");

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
    resolveExportedSymbol(
        filePath: string,
        exportedName: string,
    ) {
        const node = this.findFile(filePath);

        if (!node) {
            return null;
        }

        return this.resolver.resolveExportedSymbol(
            node,
            exportedName,
        );
    }

}