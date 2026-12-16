// path: packages\core\src\intelligence\queries\referenceQueries.ts

import type {
    RepositoryGraph,
} from "../../graph/index.js";

import type {
    Resolver,
    ResolvedReference,
} from "../../resolver/index.js";

export class ReferenceQueries {

    private readonly resolvedReferences: readonly ResolvedReference[];

    constructor(
        private readonly graph: RepositoryGraph,
        private readonly resolver: Resolver,
    ) {

        this.resolvedReferences =
            this.resolver
                .resolveGraph()
                .flatMap(
                    node => node.references,
                );

    }

    private getResolvedReferences(): readonly ResolvedReference[] {

        return this.resolvedReferences;

    }

    getAll(): readonly ResolvedReference[] {

        return this.getResolvedReferences();

    }

    findByName(
        name: string,
    ): readonly ResolvedReference[] {

        return this.getResolvedReferences().filter(
            reference =>
                reference.reference.name === name,
        );

    }

    findByFile(
        file: string,
    ): readonly ResolvedReference[] {

        return this.getResolvedReferences().filter(
            reference =>
                reference.node.document.file.path === file,
        );

    }

    findBySymbol(
        symbolId: string,
    ): readonly ResolvedReference[] {

        return this.getResolvedReferences().filter(
            reference =>
                reference.symbol?.id === symbolId,
        );

    }

    findResolved(): readonly ResolvedReference[] {
        return this.getResolvedReferences().filter(
            reference =>
                reference.resolutionStatus === "resolved",
        );
    }

    findUnresolved(): readonly ResolvedReference[] {
        return this.getResolvedReferences().filter(
            reference =>
                reference.resolutionStatus === "unresolved",
        );
    }

}
