// path: packages\core\src\intelligence\queries\referenceQueries.ts

import type {
    RepositoryGraph,
} from "../../graph/index.js";

import type {
    Resolver,
    ResolvedReference,
} from "../../resolver/index.js";

export class ReferenceQueries {

    constructor(
        readonly graph: RepositoryGraph,
        readonly resolver: Resolver,
    ) {}

    private getResolvedReferences(): readonly ResolvedReference[] {

        return this.resolver
            .resolveGraph()
            .flatMap(
                node => node.references,
            );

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

    findResolved(): readonly ResolvedReference[] {

        return this.getResolvedReferences().filter(
            reference =>
                reference.symbol !== null,
        );

    }

    findUnresolved(): readonly ResolvedReference[] {

        return this.getResolvedReferences().filter(
            reference =>
                reference.symbol === null,
        );

    }

    findReferences(
        entityId: string,
    ): readonly ResolvedReference[] {

        const resolved =
            this.resolver.resolveEntity(
                entityId,
            );

        if (!resolved) {
            return [];
        }

        return this.getResolvedReferences().filter(
            reference =>
                reference.symbol?.name ===
                resolved.entity.name,
        );

    }

}