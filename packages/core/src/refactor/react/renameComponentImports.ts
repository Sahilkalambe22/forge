// path: packages/core/src/refactor/react/renameComponentImports.ts

import type { File } from "@babel/types";

import { traverse } from "../../parser/ast/index.js";

import type { RefactorResult } from "../shared/types.js";

export function renameComponentImports(
    ast: File,
    oldName: string,
    newName: string,
): RefactorResult {

    let changed = false;

    traverse(ast, {

        ImportDefaultSpecifier(path) {
            if (path.node.local.name !== oldName) {
                return;
            }

            path.node.local.name = newName;
            changed = true;
        },

        ImportSpecifier(path) {
            const { imported, local } = path.node;

            if (
                imported.type !== "Identifier" ||
                imported.name !== oldName
            ) {
                return;
            }

            imported.name = newName;

            if (local.name === oldName) {
                local.name = newName;
            }

            changed = true;
        }

    });

    return {
        ast,
        changed,
    };
}