// path: packages\plugins\mern\src\parser\express\visitor.ts


import traverse from "@babel/traverse";
import * as t from "@babel/types";

import type { ExpressRouteMetadata } from "../../parser/types.js";

import {
    getIdentifier,
    getStringLiteral,
    isExpressObject,
    isHttpMethod,
    isExpressRouteCall,
} from "./helpers.js";

export function visitExpressRoutes(
    ast: t.File,
): ExpressRouteMetadata[] {
    const routes: ExpressRouteMetadata[] = [];

    traverse(ast, {
        CallExpression(path) {
            const callee = path.node.callee;

            if (!t.isMemberExpression(callee) || !isExpressRouteCall(path)) {
                return;
            }

            const receiver = callee.object;

            let isExpressReceiver = isExpressObject(receiver);

            if (!isExpressReceiver && t.isIdentifier(receiver)) {
                const binding = path.scope.getBinding(receiver.name);

                if (binding?.path.isVariableDeclarator()) {
                    const initializer = binding.path.node.init;

                    if (
                        t.isCallExpression(initializer) &&
                        t.isIdentifier(initializer.callee, { name: "Router" })
                    ) {
                        const routerBinding =
                            binding.path.scope.getBinding("Router");

                        if (routerBinding?.path.isImportSpecifier()) {
                            const declaration = routerBinding.path.parentPath;

                            isExpressReceiver =
                                declaration?.isImportDeclaration() === true &&
                                declaration.node.source.value === "express" &&
                                t.isIdentifier(
                                    routerBinding.path.node.imported,
                                    { name: "Router" },
                                );
                        }
                    }
                }
            }

            if (!isExpressReceiver || !isHttpMethod(callee.property)) {
                return;
            }

            const args = path.node.arguments;

            if (args.length < 2) {
                return;
            }

            const routePath = getStringLiteral(args[0]);

            if (routePath === null) {
                return;
            }

            const handler = getIdentifier(args[1]);

            if (handler === null) {
                return;
            }

            routes.push({
                method: callee.property.name.toUpperCase(),
                path: routePath,
                handler,
            });
        },
    });

    return routes;
}
