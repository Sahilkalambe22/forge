// packages/core/src/symbols/symbolTable.ts

import type { CodeSymbol } from "./symbol.js";

export class SymbolTable {
    private readonly symbols = new Map<string, CodeSymbol>();

    add(symbol: CodeSymbol): void {
        this.symbols.set(symbol.id, symbol);
    }

    clear(): void {
        this.symbols.clear();
    }

    getSymbols(): CodeSymbol[] {
        return [...this.symbols.values()];
    }

    findById(id: string): CodeSymbol | undefined {
        return this.symbols.get(id);
    }

    findByName(name: string): CodeSymbol[] {
        return this.getSymbols().filter(
            (symbol) => symbol.name === name,
        );
    }
}