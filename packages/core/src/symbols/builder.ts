// packages/core/src/symbols/builder.ts

import type { ParsedDocument } from "../parser/types.js";
import { extractSymbols } from "./extractor.js";

import { SymbolTable } from "./symbolTable.js";

export function buildSymbols(
    document: ParsedDocument,
): SymbolTable {
    const table = new SymbolTable();

    for (const symbol of extractSymbols(document)) {
        table.add(symbol);
    }

    return table;
}