// path: packages/core/src/parser/extractors/imports.ts

import type { File } from "@babel/types";

import { traverse } from "../ast/traverse.js";
import type {
    ImportKind,
    ImportMetadata,
    ImportSpecifierMetadata,
} from "../types.js";

export function analyzeImports(ast: File): ImportMetadata[] {
    const imports: ImportMetadata[] = [];

    function addImport(
        source: string,
        kind: ImportKind,
    ): void {
        imports.push({
            source,
            kind,
            isSideEffectOnly: false,
            specifiers: [],
        });
    }

    traverse(ast, {
        ImportDeclaration(path) {
            const metadata: ImportMetadata = {
                source: path.node.source.value,
                kind: "static",
                isSideEffectOnly: path.node.specifiers.length === 0,
                specifiers: [],
            };

            for (const specifier of path.node.specifiers) {
                let importSpecifier: ImportSpecifierMetadata;

                switch (specifier.type) {
                    case "ImportDefaultSpecifier":
                        importSpecifier = {
                            type: "default",
                            imported: "default",
                            local: specifier.local.name,
                        };
                        break;

                    case "ImportSpecifier":
                        importSpecifier = {
                            type: "named",
                            imported:
                                specifier.imported.type === "Identifier"
                                    ? specifier.imported.name
                                    : specifier.imported.value,
                            local: specifier.local.name,
                        };
                        break;

                    case "ImportNamespaceSpecifier":
                        importSpecifier = {
                            type: "namespace",
                            imported: "*",
                            local: specifier.local.name,
                        };
                        break;

                    default:
                        continue;
                }

                metadata.specifiers.push(importSpecifier);
            }

            imports.push(metadata);
        },

        ImportExpression(path) {
            const source = path.node.source;

            if (source.type === "StringLiteral") {
                addImport(source.value, "dynamic");
            }
        },

        CallExpression(path) {
            const { callee, arguments: args } = path.node;

            if (args[0]?.type !== "StringLiteral") {
                return;
            }

            if (
                callee.type === "Identifier" &&
                callee.name === "require" &&
                !path.scope.getBinding("require")
            ) {
                addImport(args[0].value, "commonjs");
                return;
            }

            // Compatibility with ASTs representing dynamic imports
            // as CallExpression nodes.
            if (callee.type === "Import") {
                addImport(args[0].value, "dynamic");
            }
        },
    });

    return imports;
}
