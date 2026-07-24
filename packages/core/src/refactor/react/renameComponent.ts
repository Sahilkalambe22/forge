// path: packages/core/src/refactor/react/renameComponent.ts

import { generateCode } from "../../parser/ast/index.js";

import type { ParsedDocument } from "../../parser/types.js";
import type { FileEdit } from "../../editor/types.js";

import {
    renameComponentDeclaration,
    renameComponentExports,
    renameComponentImports,
    renameJSXReferences,
} from "./index.js";

export function renameComponent(
    document: ParsedDocument,
    oldName: string,
    newName: string,
): FileEdit {

    const ast = document.ast;

    renameComponentDeclaration(
        ast,
        oldName,
        newName,
    );

    renameComponentExports(
        ast,
        oldName,
        newName,
    );

    renameComponentImports(
        ast,
        oldName,
        newName,
    );

    renameJSXReferences(
        ast,
        oldName,
        newName,
    );

    return {
        path: document.file.path,
        original: document.content,
        updated: generateCode(ast),
    };
}