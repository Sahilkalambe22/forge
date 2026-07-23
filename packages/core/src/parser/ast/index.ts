// path: packages/core/src/parser/ast/index.ts

import { parseBabelAst as parseBabelAst } from "./babel.js";

import type { Document } from "../types.js";
import type { File } from "@babel/types";

export function parseAst(
    document: Document,
): File | null {
    switch (document.language) {
        case "javascript":
        case "typescript":
        case "jsx":
        case "tsx":
            return parseBabelAst(document.content);

        default:
            return null;
    }
}