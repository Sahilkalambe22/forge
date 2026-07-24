// path: packages/core/src/refactor/react/renameJSXReferences.ts

import type { File } from "@babel/types";

import { traverse } from "../../parser/ast/index.js";

import type { RefactorResult } from "../shared/types.js";

export function renameJSXReferences(
    ast: File,
    oldName: string,
    newName: string,
): RefactorResult {

    let changed = false;

    traverse(ast, {

        JSXOpeningElement(path) {
            const name = path.node.name;

            if (
                name.type !== "JSXIdentifier" ||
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
                name.type !== "JSXIdentifier" ||
                name.name !== oldName
            ) {
                return;
            }

            name.name = newName;
            changed = true;
        },

    });

    return {
        ast,
        changed,
    };

}