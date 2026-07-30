// path: packages\core\src\refactor\rename\renameDeclaration.ts

import * as t from "@babel/types";
import type { File } from "@babel/types";

import { traverse } from "../../parser/ast/index.js";

import type { RefactorResult } from "../shared/types.js";

export function renameDeclaration(
    ast: File,
    oldName: string,
    newName: string,
): RefactorResult {

    let changed = false;

    traverse(ast, {

        FunctionDeclaration(path) {
            const id = path.node.id;

            if (!id || id.name !== oldName) {
                return;
            }

            id.name = newName;
            changed = true;
        },

        VariableDeclarator(path) {
            const { id } = path.node;

            if (!t.isIdentifier(id)) {
                return;
            }

            if (id.name !== oldName) {
                return;
            }

            id.name = newName;
            changed = true;
        },

        ClassDeclaration(path) {
            const id = path.node.id;

            if (!id || id.name !== oldName) {
                return;
            }

            id.name = newName;
            changed = true;
        },

    });

    return {
        ast,
        changed,
    };
}