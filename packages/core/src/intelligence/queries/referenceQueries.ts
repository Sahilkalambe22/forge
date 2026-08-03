// path: packages\core\src\intelligence\queries\referenceQueries.ts

import type {
    ResolvedReference,
} from "../../resolver/index.js";

import type {
    RepositoryGraph,
} from "../../graph/index.js";

import type {
    Resolver,
} from "../../resolver/index.js";

export class ReferenceQueries {

    constructor(
        readonly graph: RepositoryGraph,
        readonly resolver: Resolver,
    ) {}

    findReferences(
        entityId: string,
    ): ResolvedReference[] {

        const resolved =
            this.resolver.resolveEntity(entityId);

        if (!resolved) {
            return [];
        }

        const references: ResolvedReference[] = [];

        for (const node of this.resolver.resolveGraph()) {

            for (const reference of node.references) {

                if (
                    reference.symbol?.name ===
                    resolved.entity.name
                ) {
                    references.push(reference);
                }

            }

        }

        return references;

    }

}