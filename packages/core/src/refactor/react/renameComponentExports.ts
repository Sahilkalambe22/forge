// path: packages/core/src/refactor/react/renameComponentExports.ts

import type { File } from "@babel/types";

import { traverse } from "../../parser/ast/index.js";

import type { RefactorResult } from "../shared/types.js";

export function renameComponentExports(
    ast: File,
    oldName: string,
    newName: string,
): RefactorResult {

    let changed = false;

    traverse(ast, {

        ExportDefaultDeclaration(path) {
            const declaration = path.node.declaration;

            if (declaration.type !== "Identifier") {
                return;
            }

            if (declaration.name !== oldName) {
                return;
            }

            declaration.name = newName;
            changed = true;
        },

        ExportSpecifier(path) {
            const { local, exported } = path.node;

            if (local.name !== oldName) {
                return;
            }

            local.name = newName;

            if (
                exported.type === "Identifier" &&
                exported.name === oldName
            ) {
                exported.name = newName;
            }

            changed = true;
        }

    });

    return {
        ast,
        changed,
    };
}