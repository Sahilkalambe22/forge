// path: packages\core\src\intelligence\queries\referenceQueries.ts

import type {
    Resolver,
    ResolvedReference,
} from "../../resolver/index.js";

function addToIndex<K>(
    index: Map<K, ResolvedReference[]>,
    key: K,
    reference: ResolvedReference,
): void {
    const entries = index.get(key);

    if (entries) {
        entries.push(reference);
        return;
    }

    index.set(key, [reference]);
}

export class ReferenceQueries {
    private readonly allReferences: ResolvedReference[] = [];

    private readonly referencesByName =
        new Map<string, ResolvedReference[]>();

    private readonly referencesByFile =
        new Map<string, ResolvedReference[]>();

    private readonly referencesBySymbol =
        new Map<string, ResolvedReference[]>();

    private readonly resolvedReferences: ResolvedReference[] = [];

    private readonly unresolvedReferences: ResolvedReference[] = [];

    constructor(resolver: Resolver) {
        const nodes = resolver.resolveGraph();

        for (const node of nodes) {
            for (const reference of node.references) {
                this.allReferences.push(reference);

                addToIndex(
                    this.referencesByName,
                    reference.reference.name,
                    reference,
                );

                addToIndex(
                    this.referencesByFile,
                    reference.node.document.file.path,
                    reference,
                );

                if (reference.symbol) {
                    addToIndex(
                        this.referencesBySymbol,
                        reference.symbol.id,
                        reference,
                    );
                }

                if (reference.resolutionStatus === "resolved") {
                    this.resolvedReferences.push(reference);
                }

                if (reference.resolutionStatus === "unresolved") {
                    this.unresolvedReferences.push(reference);
                }
            }
        }
    }

    getAll(): readonly ResolvedReference[] {
        return this.allReferences;
    }

    findByName(
        name: string,
    ): readonly ResolvedReference[] {
        return this.referencesByName.get(name) ?? [];
    }

    findByFile(
        file: string,
    ): readonly ResolvedReference[] {
        return this.referencesByFile.get(file) ?? [];
    }

    findBySymbol(
        symbolId: string,
    ): readonly ResolvedReference[] {
        return this.referencesBySymbol.get(symbolId) ?? [];
    }

    findResolved(): readonly ResolvedReference[] {
        return this.resolvedReferences;
    }

    findUnresolved(): readonly ResolvedReference[] {
        return this.unresolvedReferences;
    }
}
