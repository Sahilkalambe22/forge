// path: packages\core\src\intelligence\queries\symbolQueries.ts

import type {
    CodeSymbol,
    SymbolKind,
} from "../../symbols/index.js";

import type { RepositoryGraph } from "../../graph/index.js";

export class SymbolQueries {

    constructor(
        private readonly graph: RepositoryGraph,
    ) {}

    getAll(): readonly CodeSymbol[] {

        return this.graph
            .getNodes()
            .flatMap(
                node => node.symbols.getSymbols(),
            );

    }

    findByName(
        name: string,
    ): readonly CodeSymbol[] {

        return this.getAll().filter(
            symbol =>
                symbol.name === name,
        );

    }

    findByKind(
        kind: SymbolKind,
    ): readonly CodeSymbol[] {

        return this.getAll().filter(
            symbol =>
                symbol.kind === kind,
        );

    }

    findExported(): readonly CodeSymbol[] {

        return this.getAll().filter(
            symbol =>
                symbol.exported,
        );

    }

    findDefaultExport(): readonly CodeSymbol[] {

        return this.getAll().filter(
            symbol =>
                symbol.defaultExport,
        );

    }

    findByFile(
        file: string,
    ): readonly CodeSymbol[] {

        const node =
            this.graph.getNode(file);

        if (!node) {
            return [];
        }

        return node.symbols.getSymbols();

    }

}