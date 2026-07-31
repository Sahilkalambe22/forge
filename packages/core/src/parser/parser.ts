// path: packages/core/src/parser/parser.ts

import { parseAst } from "./ast/index.js";
import { analyzeImports } from "./extractors/imports.js";
import { analyzeExports } from "./extractors/exports.js";
import type { ParserCapability } from "../../../plugin/src/capabilities/parser.js";

import type {
  Document,
  ParsedDocument,
} from "./types.js";

export function parseDocument(
    document: Document,
    parsers: readonly ParserCapability[] = [],
): ParsedDocument | null {
  const ast = parseAst(document);

  if (!ast) {
    return null;
  }

  const metadata: Record<string, unknown> = {};

for (const parser of parsers) {
  metadata[parser.id] = parser.parse(ast);
}

  return {
    ...document,
    ast,
    imports: analyzeImports(ast),
    exports: analyzeExports(ast),
    metadata,
  };
}