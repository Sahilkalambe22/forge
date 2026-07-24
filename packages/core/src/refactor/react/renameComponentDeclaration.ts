// path: packages/core/src/refactor/react/renameComponentDeclaration.ts

import { traverse } from "../../parser/ast/index.js";

import type { File } from "@babel/types";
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

    if (!id) {
        return;
    }

    if (id.name !== oldName) {
        return;
    }

    id.name = newName;
    changed = true;
}
    });

    return {
        ast,
        changed,
    };
}