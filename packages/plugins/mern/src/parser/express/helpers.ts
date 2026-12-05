// path: packages\plugins\mern\src\parser\express\helpers.ts

import * as t from "@babel/types";

import type { NodePath } from "@babel/traverse";

import {
  EXPRESS_OBJECTS,
  HTTP_METHODS,
} from "./constants.js";

export function isExpressObject(node: t.Node): boolean {
    return (
        t.isIdentifier(node) &&
        EXPRESS_OBJECTS.has(node.name)
    );
}

export function isHttpMethod(node: t.Node): node is t.Identifier {
  return (
    t.isIdentifier(node) &&
    HTTP_METHODS.has(node.name)
  );
}

export function getStringLiteral(
  node: t.Node,
): string | null {
  return t.isStringLiteral(node)
    ? node.value
    : null;
}

export function getIdentifier(
  node: t.Node,
): string | null {
  return t.isIdentifier(node)
    ? node.name
    : null;
}

export function isExpressRouteCall(
    callPath: NodePath<t.CallExpression>,
): boolean {
    const callee = callPath.node.callee;

    if (!t.isMemberExpression(callee) ||
        !isHttpMethod(callee.property)) {
        return false;
    }

    const receiver = callee.object;

    if (isExpressObject(receiver)) {
        return true;
    }

    if (!t.isIdentifier(receiver)) {
        return false;
    }

    const binding = callPath.scope.getBinding(receiver.name);

    if (!binding?.path.isVariableDeclarator()) {
        return false;
    }

    const initializer = binding.path.node.init;

    if (!t.isCallExpression(initializer) ||
        !t.isIdentifier(initializer.callee, { name: "Router" })) {
        return false;
    }

    const routerBinding = binding.path.scope.getBinding("Router");

    if (!routerBinding?.path.isImportSpecifier()) {
        return false;
    }

    const declaration = routerBinding.path.parentPath;

    if (!declaration?.isImportDeclaration() ||
        declaration.node.source.value !== "express") {
        return false;
    }

    return routerBinding.path.node.imported.type === "Identifier" &&
        routerBinding.path.node.imported.name === "Router";
}