// path: packages/core/src/refactor/react/renameComponentReferences.ts

import * as t from "@babel/types";
import type { File } from "@babel/types";
import type { NodePath } from "@babel/traverse";

import { traverse } from "../../parser/ast/index.js";

import type { RefactorResult } from "../shared/types.js";

function shouldSkipIdentifier(
    path: NodePath<t.Identifier>,
): boolean {

    const parent = path.parent;

    if (!parent) {
        return false;
    }

    //
    // declarations
    //

    if (
        t.isFunctionDeclaration(parent) &&
        parent.id === path.node
    ) {
        return true;
    }

    if (
        t.isClassDeclaration(parent) &&
        parent.id === path.node
    ) {
        return true;
    }

    if (
        t.isVariableDeclarator(parent) &&
        parent.id === path.node
    ) {
        return true;
    }

    //
    // imports
    //

    if (
        t.isImportSpecifier(parent) ||
        t.isImportDefaultSpecifier(parent) ||
        t.isImportNamespaceSpecifier(parent)
    ) {
        return true;
    }

    //
    // exports
    //

    if (
        t.isExportSpecifier(parent)
    ) {
        return true;
    }

    return false;
}

export function renameComponentReferences(
    ast: File,
    oldName: string,
    newName: string,
): RefactorResult {

    let changed = false;

    traverse(ast, {

        JSXOpeningElement(path) {

            const name = path.node.name;

            if (
                !t.isJSXIdentifier(name) ||
                name.name !== oldName
            ) {
                return;
            }

            name.name = newName;
            changed = true;
        },

        JSXClosingElement(path) {

            const name = path.node.name;

            if (
                !t.isJSXIdentifier(name) ||
                name.name !== oldName
            ) {
                return;
            }

            name.name = newName;
            changed = true;
        },

        Identifier(path) {

            if (path.node.name !== oldName) {
                return;
            }

            if (shouldSkipIdentifier(path)) {
                return;
            }

            path.node.name = newName;
            changed = true;
        },

    });

    return {
        ast,
        changed,
    };
}