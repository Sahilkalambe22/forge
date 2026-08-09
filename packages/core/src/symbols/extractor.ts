// path: packages\core\src\symbols\extractor.ts

import * as t from "@babel/types";

import type { ParsedDocument } from "../parser/types.js";
import { traverse } from "../parser/ast/traverse.js";
import type { CodeSymbol } from "./symbol.js";
import { symbolId } from "./utils.js";

interface ExportInfo {
    defaultExport: boolean;
    exported: boolean;
}

function locationKey(location: t.SourceLocation): string {
    return `${location.start.line}:${location.start.column}`;
}

function exportedSymbols(
    document: ParsedDocument,
): Map<string, ExportInfo> {
    const exports = new Map<string, ExportInfo>();

    const mark = (
        location: t.SourceLocation,
        defaultExport: boolean,
    ) => {
        const existing = exports.get(locationKey(location));

        exports.set(locationKey(location), {
            exported: true,
            defaultExport: defaultExport || existing?.defaultExport === true,
        });
    };

    traverse(document.ast, {
        ExportNamedDeclaration(path) {
            const declaration = path.node.declaration;

            if (
                declaration &&
                (t.isFunctionDeclaration(declaration) ||
                    t.isClassDeclaration(declaration) ||
                    t.isTSInterfaceDeclaration(declaration) ||
                    t.isTSTypeAliasDeclaration(declaration) ||
                    t.isTSEnumDeclaration(declaration)) &&
                declaration.id
            ) {
                const binding = path.scope.getBinding(declaration.id.name);

                if (binding?.identifier.loc) {
                    mark(binding.identifier.loc, false);
                }
            }

            if (declaration && t.isVariableDeclaration(declaration)) {
                for (const declarator of declaration.declarations) {
                    if (!t.isIdentifier(declarator.id)) {
                        continue;
                    }

                    const binding = path.scope.getBinding(declarator.id.name);

                    if (binding?.identifier.loc) {
                        mark(binding.identifier.loc, false);
                    }
                }
            }

            for (const specifier of path.node.specifiers) {
                if (
                    !t.isExportSpecifier(specifier) ||
                    !t.isIdentifier(specifier.local)
                ) {
                    continue;
                }

                const binding = path.scope.getBinding(specifier.local.name);

                if (!binding?.identifier.loc) {
                    continue;
                }

                mark(
                    binding.identifier.loc,
                    t.isIdentifier(specifier.exported) &&
                        specifier.exported.name === "default",
                );
            }
        },

        ExportDefaultDeclaration(path) {
            const declaration = path.node.declaration;
            const name = t.isIdentifier(declaration)
                ? declaration.name
                : (t.isFunctionDeclaration(declaration) || t.isClassDeclaration(declaration))
                    ? declaration.id?.name
                    : undefined;

            if (!name) {
                return;
            }

            const binding = path.scope.getBinding(name);

            if (binding?.identifier.loc) {
                mark(binding.identifier.loc, true);
            }
        },
    });

    return exports;
}

export function extractSymbols(
    document: ParsedDocument,
): CodeSymbol[] {
    const symbols: CodeSymbol[] = [];
    const exports = exportedSymbols(document);

    const add = (
        name: string,
        kind: CodeSymbol["kind"],
        location: CodeSymbol["location"] | null | undefined,
    ) => {
        if (!location) {
            return;
        }

        const exportInfo = exports.get(locationKey(location));

        symbols.push({
            id: symbolId(document.file.relativePath, name, location),
            name,
            kind,
            exported: exportInfo?.exported ?? false,
            defaultExport: exportInfo?.defaultExport ?? false,
            location,
        });
    };

    traverse(document.ast, {
        ClassDeclaration(path) {
            if (path.node.id) add(path.node.id.name, "class", path.node.id.loc);
        },
        FunctionDeclaration(path) {
            if (path.node.id) add(path.node.id.name, "function", path.node.id.loc);
        },
        VariableDeclarator(path) {
            if (path.node.id.type === "Identifier") {
                add(path.node.id.name, "variable", path.node.id.loc);
            }
        },
        TSInterfaceDeclaration(path) {
            add(path.node.id.name, "interface", path.node.id.loc);
        },
        TSTypeAliasDeclaration(path) {
            add(path.node.id.name, "type", path.node.id.loc);
        },
        TSEnumDeclaration(path) {
            add(path.node.id.name, "enum", path.node.id.loc);
        },
    });

    return symbols;
}
