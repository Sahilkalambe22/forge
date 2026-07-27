// path: packages/core/src/refactor/react/renameComponentDeclaration.ts

import * as t from "@babel/types";
import type { File } from "@babel/types";

import { traverse } from "../../parser/ast/index.js";

import type { RefactorResult } from "../shared/types.js";

export function renameComponentDeclaration(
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
            const { id, init } = path.node;

            if (!t.isIdentifier(id)) {
                return;
            }

            if (
                !t.isArrowFunctionExpression(init) &&
                !t.isFunctionExpression(init)
            ) {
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