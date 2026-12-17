// packages/core/src/resolver/resolver.ts

import type {
    GraphNode,
    RepositoryGraph,
} from "../graph/index.js";

import {
    resolveReferences,
    resolveExportedSymbol as resolveExport,
} from "./referenceResolver.js";

import {
    resolveImports,
} from "./importResolver.js";

import {
    resolveEntity,
} from "./entityResolver.js";

import type {
    ResolvedEntity,
    ResolvedNode,
} from "./types.js";

export class Resolver {

    constructor(
        private readonly graph: RepositoryGraph,
    ) { }

    resolveNode(
        node: GraphNode,
    ): ResolvedNode {

        const imports =
            resolveImports(
                this.graph,
                node,
            );

        const references =
            resolveReferences(
                this.graph,
                node,
                imports,
            );

        return {
            node,
            imports,
            references,
        };

    }

    resolveGraph(): ResolvedNode[] {

        return this.graph
            .getNodes()
            .map(
                node =>
                    this.resolveNode(node),
            );

    }

    resolveEntity(
        entityId: string,
    ): ResolvedEntity | null {

        return resolveEntity(
            this.graph,
            entityId,
        );

    }
    resolveExportedSymbol(
        node: GraphNode,
        exportedName: string,
    ) {
        return resolveExport(
            this.graph,
            node,
            exportedName,
        );
    }

}