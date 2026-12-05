// path: packages\plugins\mern\src\editor\renameExpressRoute.ts

import { parse, print } from "recast";
import traverse from "@babel/traverse";
import * as t from "@babel/types";

import type { RenameOperation } from "../../../../core/src/operations/index.js";
import type { EntityExecutionContext } from "../../../../core/src/editor/context.js";
import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExpressRouteEntity } from "../entities/route.js";

import { parseBabelAst } from "../../../../core/src/parser/ast/index.js";
import { isExpressRouteCall } from "../parser/express/helpers.js";

function failure(diagnostic: string): EditResult {
    return {
        success: false,
        edits: [],
        diagnostics: [diagnostic],
    };
}

function parseRouteAst(source: string): t.File {
    return parse(source, {
        parser: {
            parse(code: string) {
                return parseBabelAst(code);
            },
        },
    }) as unknown as t.File;
}

export function renameExpressRoute(
    context: EntityExecutionContext,
    operation: RenameOperation,
): EditResult {
    if (context.entity.type !== "route") {
        return failure("Entity is not an Express route.");
    }

    const entity = context.entity as ExpressRouteEntity;
    const newPath = operation.data.newName;

    if (!newPath.trim()) {
        return failure("Route path cannot be empty.");
    }

    if (newPath === entity.path) {
        return failure("Route already has this path.");
    }

    const source = context.node.document.content;
    const ast = parseRouteAst(source);

    const matches: Array<{
        path: import("@babel/traverse").NodePath<t.StringLiteral>;
        receiverName: string;
    }> = [];

    traverse(ast, {
        CallExpression(callPath) {
            if (!isExpressRouteCall(callPath)) {
                return;
            }

            const callee = callPath.node.callee;

            if (
                !t.isMemberExpression(callee) ||
                !t.isIdentifier(callee.object) ||
                !t.isIdentifier(callee.property) ||
                callee.property.name.toUpperCase() !== entity.method
            ) {
                return;
            }

            const routeArgument = callPath.get("arguments.0");

            if (
                !routeArgument.isStringLiteral() ||
                routeArgument.node.value !== entity.path
            ) {
                return;
            }

            matches.push({
                path: routeArgument,
                receiverName: callee.object.name,
            });
        },
    });

    if (matches.length !== 1) {
        return failure(
            `Expected one matching route declaration, found ${matches.length}.`,
        );
    }

    const match = matches[0];

    if (!match) {
        return failure("Unable to locate route declaration.");
    }

    let duplicate = false;

    traverse(ast, {
        CallExpression(callPath) {
            if (!isExpressRouteCall(callPath)) {
                return;
            }

            const callee = callPath.node.callee;

            if (
                !t.isMemberExpression(callee) ||
                !t.isIdentifier(callee.object, {
                    name: match.receiverName,
                }) ||
                !t.isIdentifier(callee.property) ||
                callee.property.name.toUpperCase() !== entity.method
            ) {
                return;
            }

            const argument = callPath.node.arguments[0];

            if (
                t.isStringLiteral(argument) &&
                argument.value === newPath
            ) {
                duplicate = true;
            }
        },
    });

    if (duplicate) {
        return failure(
            `Route already exists: ${entity.method} ${newPath}`,
        );
    }

    match.path.node.value = newPath;

    return {
        success: true,
        edits: [
            {
                path: context.node.document.file.path,
                original: source,
                updated: print(ast).code,
            },
        ],
        diagnostics: [],
    };
}