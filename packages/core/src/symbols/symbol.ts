// path: packages/core/src/symbols/symbol.ts
import type { SourceLocation } from "@babel/types";

export type SymbolKind =
    | "class"
    | "function"
    | "variable"
    | "interface"
    | "type"
    | "enum";

export interface CodeSymbol {
    id: string;

    name: string;

    kind: SymbolKind;

    exported: boolean;

    defaultExport: boolean;

    location: SourceLocation;
}