// path: packages/core/src/parser/ast/babel.ts

import { parse, type ParseResult } from "@babel/parser";
import type { File } from "@babel/types";

import type { Document } from "../types.js";

export function parseBabelAst(code: string): ParseResult<File> {
  return parse(code, {
    sourceType: "module",
    plugins: [
      "jsx",
      "typescript",
    ],
    errorRecovery: true,
    allowImportExportEverywhere: false,
    tokens: true,
  });
}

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