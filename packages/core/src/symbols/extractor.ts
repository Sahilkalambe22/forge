// packages/core/src/symbols/extractor.ts

import type { ParsedDocument } from "../parser/types.js";
import { traverse } from "../parser/ast/traverse.js";
import type { CodeSymbol } from "./symbol.js";
import { symbolId } from "./utils.js";

export function extractSymbols(
    document: ParsedDocument,
): CodeSymbol[] {
    const symbols: CodeSymbol[] = [];
    const namedExports = new Set(
        document.exports
            .filter((entry) => entry.type === "named" && entry.local)
            .map((entry) => entry.local),
    );
    const defaultExports = new Set(
        document.exports
            .filter((entry) => entry.type === "default" && entry.local)
            .map((entry) => entry.local),
    );

    const add = (
        name: string,
        kind: CodeSymbol["kind"],
        location: CodeSymbol["location"] | null | undefined,
    ) => {
        if (!location) {
            return;
        }

        symbols.push({
            id: symbolId(document.file.relativePath, name),
            name,
            kind,
            exported: namedExports.has(name) || defaultExports.has(name),
            defaultExport: defaultExports.has(name),
            location,
        });
    };

    traverse(document.ast, {
        ClassDeclaration(path) {
            if (path.node.id) add(path.node.id.name, "class", path.node.loc);
        },
        FunctionDeclaration(path) {
            if (path.node.id) add(path.node.id.name, "function", path.node.loc);
        },
        VariableDeclarator(path) {
            if (path.node.id.type === "Identifier") {
                add(path.node.id.name, "variable", path.node.loc);
            }
        },
        TSInterfaceDeclaration(path) {
            add(path.node.id.name, "interface", path.node.loc);
        },
        TSTypeAliasDeclaration(path) {
            add(path.node.id.name, "type", path.node.loc);
        },
        TSEnumDeclaration(path) {
            add(path.node.id.name, "enum", path.node.loc);
        },
    });

    return symbols;
}
