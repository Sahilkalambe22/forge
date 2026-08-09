// packages/core/src/references/helpers.ts

import type { NodePath } from "@babel/traverse";
import * as t from "@babel/types";

export function isDeclarationIdentifier(
    path: NodePath<t.Identifier>,
): boolean {
    const parent = path.parent;

    return (
        (t.isVariableDeclarator(parent) && parent.id === path.node) ||
        (t.isFunctionDeclaration(parent) && parent.id === path.node) ||
        (t.isFunctionExpression(parent) && parent.id === path.node) ||
        (t.isClassDeclaration(parent) && parent.id === path.node) ||
        (t.isClassExpression(parent) && parent.id === path.node) ||
        (t.isCatchClause(parent) && parent.param === path.node)
    );
}

export function isImportOrExportIdentifier(
    path: NodePath<t.Identifier>,
): boolean {
    const parent = path.parent;

    return (
        t.isImportSpecifier(parent) ||
        t.isImportDefaultSpecifier(parent) ||
        t.isImportNamespaceSpecifier(parent) ||
        t.isExportSpecifier(parent)
    );
}

export function isObjectPropertyKey(
    path: NodePath<t.Identifier>,
): boolean {
    const parent = path.parent;

    return (
        t.isObjectProperty(parent) &&
        parent.key === path.node &&
        !parent.computed
    );
}

export function isMemberProperty(
    path: NodePath<t.Identifier>,
): boolean {
    const parent = path.parent;

    return (
        t.isMemberExpression(parent) &&
        parent.property === path.node &&
        !parent.computed
    );
}

export function isJSXMemberProperty(
    path: NodePath<t.JSXIdentifier>,
): boolean {
    const parent = path.parent;

    return (
        t.isJSXMemberExpression(parent) &&
        parent.property === path.node
    );
}
