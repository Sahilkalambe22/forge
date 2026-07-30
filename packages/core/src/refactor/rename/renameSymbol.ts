// path: packages\core\src\refactor\rename\renameSymbol.ts

import { generateCode } from "../../parser/ast/index.js";

import type { ParsedDocument } from "../../parser/types.js";
import type { FileEdit } from "../../editor/types.js";

import {
    renameDeclaration,
    renameExports,
    renameImports,
    renameReferences,
} from "./index.js";

const visitors = [
    renameDeclaration,
    renameExports,
    renameImports,
    renameReferences,
] as const;

export function renameSymbol(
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