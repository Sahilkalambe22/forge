// path: packages\core\src\intelligence\queries\referenceQueries.ts

import type {
    Resolver,
    ResolvedReference,
} from "../../resolver/index.js";

export class ReferenceQueries {
    private readonly resolvedReferences: readonly ResolvedReference[];

    constructor(
        resolver: Resolver,
    ) {
        this.resolvedReferences =
            resolver
                .resolveGraph()
                .flatMap(node => node.references);
    }

    getAll(): readonly ResolvedReference[] {
        return this.resolvedReferences;
    }

    findByName(
        name: string,
    ): readonly ResolvedReference[] {
        return this.resolvedReferences.filter(
            reference => reference.reference.name === name,
        );
    }

    findByFile(
        file: string,
    ): readonly ResolvedReference[] {
        return this.resolvedReferences.filter(
            reference =>
                reference.node.document.file.path === file,
        );
    }

    findBySymbol(
        symbolId: string,
    ): readonly ResolvedReference[] {
        return this.resolvedReferences.filter(
            reference => reference.symbol?.id === symbolId,
        );
    }

    findResolved(): readonly ResolvedReference[] {
        return this.resolvedReferences.filter(
            reference => reference.resolutionStatus === "resolved",
        );
    }

    findUnresolved(): readonly ResolvedReference[] {
        return this.resolvedReferences.filter(
            reference => reference.resolutionStatus === "unresolved",
        );
    }
}
