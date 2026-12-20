// path: packages\plugins\mern\src\parser\react\analyzer.ts

import * as t from "@babel/types";
import traverse, { NodePath } from "@babel/traverse";

import type { ReactMetadata } from "../../parser/types.js";

import { visitReactComponents } from "./visitor.js";

function findLazyImports(ast: t.File): string[] {
    const sources = new Set<string>();

    traverse(ast, {
        CallExpression(path) {
            const { callee, arguments: args } = path.node;

            if (
                !t.isIdentifier(callee, { name: "lazy" }) ||
                !args[0] ||
                !t.isArrowFunctionExpression(args[0]) &&
                !t.isFunctionExpression(args[0])
            ) {
                return;
            }

            const binding = path.scope.getBinding("lazy");

            if (
                !binding ||
                !binding.path.isImportSpecifier() ||
                binding.path.parentPath?.isImportDeclaration() !== true ||
                binding.path.parentPath.node.source.value !== "react" ||
                !t.isIdentifier(binding.path.node.imported, { name: "lazy" })
            ) {
                return;
            }

            const callback = path.get("arguments.0");

            if (!callback || !callback.isNodeType("Function")) {
                return;
            }

            callback.traverse({
                ImportExpression(importPath) {
                    if (t.isStringLiteral(importPath.node.source)) {
                        sources.add(importPath.node.source.value);
                    }
                },
                CallExpression(importPath) {
                    if (
                        t.isImport(importPath.node.callee) &&
                        t.isStringLiteral(importPath.node.arguments[0])
                    ) {
                        sources.add(importPath.node.arguments[0].value);
                    }
                },
            });
        },
    });

    return [...sources];
}

export function analyzeReact(ast: t.File): ReactMetadata {
    return {
        components: visitReactComponents(ast),
        lazyImports: findLazyImports(ast),
    };
}