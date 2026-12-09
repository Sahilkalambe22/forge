// path: packages\plugins\mern\src\editor\manageExpressRoute.ts

import { parse, print } from "recast";
import traverse from "@babel/traverse";
import * as t from "@babel/types";
import path from "node:path";

import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { Operation, UpdateOperation, DeleteOperation, MoveOperation } from "../../../../core/src/operations/index.js";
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
    supports(context, operation): boolean {
        if (
            operation.kind !== "update" &&
            operation.kind !== "delete" &&
            operation.kind !== "move"
        ) {
            return false;
        }

        if (
            operation.kind === "update" &&
            operation.data.type !== "express-route"
        ) {
            return false;
        }

        return context.resolver.resolveEntity(
            operation.entityId,
        )?.entity.type === "route";
    },

    execute(context, operation): EditResult {
        if (operation.kind === "move") {
            return moveExpressRoute(context, operation);
        }
        if (operation.kind === "delete") {
            return deleteExpressRoute(context, operation);
        }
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

function deleteExpressRoute(
    context: ExecutionContext,
    operation: DeleteOperation,
): EditResult {
    const resolved = context.resolver.resolveEntity(
        operation.entityId,
    );

    if (!resolved || resolved.entity.type !== "route") {
        return failure("Unable to resolve Express route for deletion.");
    }

    const entity = resolved.entity as ExpressRouteEntity;
    const source = resolved.node.document.content;

    const ast = parse(source, {
        parser: {
            parse(code: string) {
                return parseBabelAst(code);
            },
        },
    }) as unknown as t.File;

    const matches: Array<
        import("@babel/traverse").NodePath<t.ExpressionStatement>
    > = [];

    traverse(ast, {
        CallExpression(callPath) {
            if (!isExpressRouteCall(callPath)) {
                return;
            }

            const callee = callPath.node.callee;
            const args = callPath.node.arguments;

            if (
                !t.isMemberExpression(callee) ||
                !t.isIdentifier(callee.property) ||
                !t.isStringLiteral(args[0]) ||
                !t.isIdentifier(args[1])
            ) {
                return;
            }

            const matchesRoute =
                callee.property.name.toUpperCase() === entity.method &&
                args[0].value === entity.path &&
                args[1].name === entity.handler;

            if (!matchesRoute) {
                return;
            }

            const statement = callPath.parentPath;

            if (
                !statement.isExpressionStatement() ||
                statement.node.expression !== callPath.node
            ) {
                return;
            }

            matches.push(statement);
        },
    });

    if (matches.length !== 1) {
        return failure(
            `Expected one matching route declaration, found ${matches.length}.`,
        );
    }

    matches[0]!.remove();

    return {
        success: true,
        edits: [{
            path: resolved.node.document.file.path,
            original: source,
            updated: print(ast).code,
        }],
        diagnostics: [],
    };
}

function moveExpressRoute(
    context: ExecutionContext,
    operation: MoveOperation,
): EditResult {
    const resolved = context.resolver.resolveEntity(operation.entityId);

    if (!resolved || resolved.entity.type !== "route") {
        return failure("Unable to resolve Express route for movement.");
    }

    const entity = resolved.entity as ExpressRouteEntity;
    const sourcePath = resolved.node.document.file.path;
    const destinationPath = path.resolve(
        context.projectRoot,
        operation.data.destination,
    );

    const relativeDestination = path.relative(
        context.projectRoot,
        destinationPath,
    );

    if (
        path.isAbsolute(operation.data.destination) ||
        relativeDestination === ".." ||
        relativeDestination.startsWith(`..${path.sep}`)
    ) {
        return failure("Route destination must stay inside the project.");
    }

    if (sourcePath === destinationPath) {
        return failure("Route is already in that file.");
    }

    const destinationNode =
        context.intelligence.findFile(destinationPath);

    if (!destinationNode) {
        return failure(`Route destination does not exist: ${destinationPath}`);
    }

    const source = resolved.node.document.content;
    const destination = destinationNode.document.content;

    const sourceAst = parse(source, {
        parser: {
            parse(code: string) {
                return parseBabelAst(code);
            },
        },
    }) as unknown as t.File;

    const destinationAst = parse(destination, {
        parser: {
            parse(code: string) {
                return parseBabelAst(code);
            },
        },
    }) as unknown as t.File;

    const sourceMatches: Array<{
        call: import("@babel/traverse").NodePath<t.CallExpression>;
        statement: import("@babel/traverse").NodePath<t.ExpressionStatement>;
    }> = [];

    traverse(sourceAst, {
        CallExpression(callPath) {
            if (!isExpressRouteCall(callPath)) return;

            const callee = callPath.node.callee;
            const args = callPath.node.arguments;

            if (
                !t.isMemberExpression(callee) ||
                !t.isIdentifier(callee.property) ||
                !t.isStringLiteral(args[0]) ||
                !t.isIdentifier(args[1])
            ) {
                return;
            }

            if (
                callee.property.name.toUpperCase() !== entity.method ||
                args[0].value !== entity.path ||
                args[1].name !== entity.handler
            ) {
                return;
            }

            const statement = callPath.parentPath;

            if (
                statement.isExpressionStatement() &&
                statement.node.expression === callPath.node
            ) {
                sourceMatches.push({
                    call: callPath,
                    statement,
                });
            }
        },
    });

    if (sourceMatches.length !== 1) {
        return failure(
            `Expected one matching source route, found ${sourceMatches.length}.`,
        );
    }

    const sourceMatch = sourceMatches[0]!;

    const destinationMatches: Array<{
        call: import("@babel/traverse").NodePath<t.CallExpression>;
        statement: import("@babel/traverse").NodePath<t.ExpressionStatement>;
        receiver: string;
    }> = [];

    traverse(destinationAst, {
        CallExpression(callPath) {
            if (!isExpressRouteCall(callPath)) return;

            const callee = callPath.node.callee;

            if (
                !t.isMemberExpression(callee) ||
                !t.isIdentifier(callee.object) ||
                !t.isIdentifier(callee.property)
            ) {
                return;
            }

            const statement = callPath.parentPath;

            if (
                !statement.isExpressionStatement() ||
                statement.node.expression !== callPath.node
            ) {
                return;
            }

            destinationMatches.push({
                call: callPath,
                statement,
                receiver: callee.object.name,
            });
        },
    });

    if (destinationMatches.length === 0) {
        return failure(
            "Destination must contain an existing Express route declaration.",
        );
    }

    const receivers = new Set(
        destinationMatches.map((match) => match.receiver),
    );

    if (receivers.size !== 1) {
        return failure(
            "Destination contains multiple Express router receivers.",
        );
    }

    const destinationReceiver = destinationMatches[0]!.receiver;

    const handlerBinding = destinationMatches[0]!.call.scope.getBinding(
        entity.handler,
    );

    if (!handlerBinding) {
        return failure(
            `Handler is not available in destination: ${entity.handler}`,
        );
    }

    const duplicate = destinationMatches.some((match) => {
        const callee = match.call.node.callee;
        const args = match.call.node.arguments;

        return (
            t.isMemberExpression(callee) &&
            t.isIdentifier(callee.property) &&
            callee.property.name.toUpperCase() === entity.method &&
            t.isStringLiteral(args[0]) &&
            args[0].value === entity.path
        );
    });

    if (duplicate) {
        return failure(
            `Route already exists in destination: ${entity.method} ${entity.path}`,
        );
    }

    const movedCall = t.cloneNode(sourceMatch.call.node, true);

    if (!t.isMemberExpression(movedCall.callee)) {
        return failure("Invalid source route declaration.");
    }

    movedCall.callee.object = t.identifier(destinationReceiver);

    const movedStatement = t.expressionStatement(movedCall);

    const lastDestinationRoute =
        destinationMatches[destinationMatches.length - 1]!;

    lastDestinationRoute.statement.insertAfter(movedStatement);
    sourceMatch.statement.remove();

    return {
        success: true,
        edits: [
            {
                path: sourcePath,
                original: source,
                updated: print(sourceAst).code,
            },
            {
                path: destinationPath,
                original: destination,
                updated: print(destinationAst).code,
            },
        ],
        diagnostics: [],
    };
}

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
