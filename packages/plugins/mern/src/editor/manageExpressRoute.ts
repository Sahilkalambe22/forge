// path: packages\plugins\mern\src\editor\manageExpressRoute.ts


import { parse, print } from "recast";
import traverse from "@babel/traverse";
import * as t from "@babel/types";

import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { Operation, UpdateOperation } from "../../../../core/src/operations/index.js";
import type { ExpressRouteEntity } from "../entities/route.js";
import type { ExecutionContext } from "../../../../core/src/editor/index.js";

import { parseBabelAst } from "../../../../core/src/parser/ast/index.js";
import { isExpressRouteCall } from "../parser/express/helpers.js";

const HTTP_METHODS = new Set([
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
]);

const IDENTIFIER_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export const manageExpressRouteExecutor: ExecutorExtension = {
    supports(
        context: ExecutionContext,
        operation: Operation,
    ): boolean {
        if (
            operation.kind !== "update" ||
            operation.data.type !== "express-route"
        ) {
            return false;
        }

        const resolved = context.resolver.resolveEntity(
            operation.entityId,
        );

        return resolved?.entity.type === "route";
    },

    execute(context, operation): EditResult {
        if (!isExpressRouteUpdate(operation)) {
            return failure("Invalid Express route update.");
        }

        const resolved = context.resolver.resolveEntity(
            operation.entityId,
        );

        if (!resolved || resolved.entity.type !== "route") {
            return failure("Unable to resolve Express route.");
        }

        const entity = resolved.entity as ExpressRouteEntity;
        const update = operation.data;

        const method = update.method ?? entity.method;
        const routePath = update.path ?? entity.path;
        const handler = update.handler ?? entity.handler;

        if (typeof method !== "string" ||
            !HTTP_METHODS.has(method)) {
            return failure(`Unsupported HTTP method: ${String(method)}`);
        }

        if (typeof routePath !== "string" || !routePath.trim()) {
            return failure("Route path cannot be empty.");
        }

        if (typeof handler !== "string" ||
            !IDENTIFIER_PATTERN.test(handler)) {
            return failure(`Invalid route handler: ${String(handler)}`);
        }

        if (method === entity.method &&
            routePath === entity.path &&
            handler === entity.handler) {
            return failure("Route has no changes.");
        }

        const source = resolved.node.document.content;
        const ast = parse(source, {
            parser: {
                parse(code: string) {
                    return parseBabelAst(code);
                },
            },
        }) as unknown as t.File;

        const matches: Array<{
            call: import("@babel/traverse").NodePath<t.CallExpression>;
            receiver: string;
        }> = [];

        traverse(ast, {
            CallExpression(callPath) {
                if (!isExpressRouteCall(callPath)) {
                    return;
                }

                const callee = callPath.node.callee;

                if (!t.isMemberExpression(callee) ||
                    !t.isIdentifier(callee.object) ||
                    !t.isIdentifier(callee.property)) {
                    return;
                }

                const args = callPath.node.arguments;

                if (!t.isStringLiteral(args[0]) ||
                    !t.isIdentifier(args[1])) {
                    return;
                }

                if (
                    callee.property.name.toUpperCase() === entity.method &&
                    args[0].value === entity.path &&
                    args[1].name === entity.handler
                ) {
                    matches.push({
                        call: callPath,
                        receiver: callee.object.name,
                    });
                }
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

                if (!t.isMemberExpression(callee) ||
                    !t.isIdentifier(callee.object, {
                        name: match.receiver,
                    }) ||
                    !t.isIdentifier(callee.property)) {
                    return;
                }

                const args = callPath.node.arguments;

                if (
                    callee.property.name.toUpperCase() === method &&
                    t.isStringLiteral(args[0]) &&
                    args[0].value === routePath &&
                    callPath.node !== match.call.node
                ) {
                    duplicate = true;
                }
            },
        });

        if (duplicate) {
            return failure(`Route already exists: ${method} ${routePath}`);
        }

        const callee = match.call.node.callee;

        if (!t.isMemberExpression(callee)) {
            return failure("Invalid route declaration.");
        }

        callee.property = t.identifier(method.toLowerCase());
        match.call.node.arguments[0] = t.stringLiteral(routePath);
        match.call.node.arguments[1] = t.identifier(handler);

        return {
            success: true,
            edits: [{
                path: resolved.node.document.file.path,
                original: source,
                updated: print(ast).code,
            }],
            diagnostics: [],
        };
    },
};

function isExpressRouteUpdate(
    operation: Operation,
): operation is UpdateOperation & {
    data: {
        type: "express-route";
        method?: string;
        path?: string;
        handler?: string;
    };
} {
    if (operation.kind !== "update" ||
        operation.data.type !== "express-route") {
        return false;
    }

    const { method, path, handler } = operation.data;

    return (
        (method === undefined || typeof method === "string") &&
        (path === undefined || typeof path === "string") &&
        (handler === undefined || typeof handler === "string") &&
        (method !== undefined || path !== undefined || handler !== undefined)
    );
}

function failure(diagnostic: string): EditResult {
    return {
        success: false,
        edits: [],
        diagnostics: [diagnostic],
    };
}
