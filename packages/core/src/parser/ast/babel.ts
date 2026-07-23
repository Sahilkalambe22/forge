// path: packages/core/src/parser/ast/babel.ts

import { parse, type ParseResult } from "@babel/parser";
import type { File } from "@babel/types";

export function parseBabelAst(code: string): ParseResult<File> {
  return parse(code, {
    sourceType: "module",
    plugins: [
      "jsx",
      "typescript",
    ],
    errorRecovery: true,
    allowImportExportEverywhere: false,
  });
}