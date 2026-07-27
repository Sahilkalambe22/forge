// path: packages/core/src/refactor/react/renameComponent.ts

import { generateCode } from "../../parser/ast/index.js";

import type { ParsedDocument } from "../../parser/types.js";
import type { FileEdit } from "../../editor/types.js";

import {
    renameComponentDeclaration,
    renameComponentExports,
    renameComponentImports,
    renameComponentReferences,
} from "./index.js";

const visitors = [
    renameComponentDeclaration,
    renameComponentExports,
    renameComponentImports,
    renameComponentReferences,
] as const;

export function renameComponent(
    document: ParsedDocument,
    oldName: string,
    newName: string,
): FileEdit {

    const { ast } = document;

    for (const visitor of visitors) {
        visitor(ast, oldName, newName);
    }

    return {
        path: document.file.path,
        original: document.content,
        updated: generateCode(ast),
    };
}